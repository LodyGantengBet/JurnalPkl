"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabase-admin";
import {
  clearStudentSession,
  getStudentSession,
  isAdminAuthenticated,
  setAdminSession,
  setStudentSession,
} from "@/lib/session";
import {
  validateJurnalInput,
  validateReviewInput,
  validateSiswaInput,
  type JurnalStatus,
} from "@/lib/validation";

export interface ActionResult {
  ok: boolean;
  error?: string;
  message?: string;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidEntityId(id: unknown): id is string | number {
  if (typeof id === "number") {
    return Number.isInteger(id) && id > 0;
  }
  const str = String(id ?? "").trim();
  if (!str) return false;
  if (UUID_REGEX.test(str)) return true;
  const num = Number(str);
  return Number.isInteger(num) && num > 0 && String(num) === str;
}

function normalizeEntityId(id: string | number): string | number {
  if (typeof id === "number") return id;
  const str = id.trim();
  if (UUID_REGEX.test(str)) return str;
  const num = Number(str);
  return Number.isInteger(num) && num > 0 && String(num) === str ? num : str;
}

function sanitizeInternalRedirect(
  target: unknown,
  fallback = "/jurnal",
): string {
  if (typeof target !== "string") return fallback;
  const trimmed = target.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return fallback;
  }
  return trimmed;
}

function generateStudentCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    const idx = crypto.randomInt(0, chars.length);
    suffix += chars[idx];
  }
  return `PKL-${suffix}`;
}

// ==========================================
// 1. AUTENTIKASI MURID (KODE SISWA) & ADMIN
// ==========================================
export async function loginSiswaAction(formData: FormData): Promise<void> {
  const rawKode = String(formData.get("kode") ?? "")
    .trim()
    .toUpperCase();
  const redirectTarget = sanitizeInternalRedirect(
    formData.get("redirectTo"),
    "/jurnal",
  );

  if (rawKode.length < 6 || rawKode.length > 12) {
    redirect(
      `/masuk?error=${encodeURIComponent(
        "Kode siswa harus terdiri dari 6–12 karakter.",
      )}`,
    );
  }

  const { data: siswa, error } = await supabaseAdmin
    .from("siswa")
    .select("id, nama, kode")
    .eq("kode", rawKode)
    .maybeSingle();

  if (error) {
    redirect(
      `/masuk?error=${encodeURIComponent(
        "Terjadi gangguan saat memverifikasi kode siswa.",
      )}`,
    );
  }

  if (!siswa) {
    redirect(
      `/masuk?error=${encodeURIComponent(
        "Kode siswa tidak ditemukan. Periksa kembali kode Anda.",
      )}`,
    );
  }

  await setStudentSession({
    siswaId: String(siswa.id),
    kode: String(siswa.kode),
    nama: String(siswa.nama),
  });

  revalidatePath("/jurnal");
  redirect(redirectTarget);
}

export async function logoutSiswaAction(): Promise<void> {
  await clearStudentSession();
  revalidatePath("/jurnal");
  redirect("/masuk");
}

export async function loginAdminAction(
  password: string,
): Promise<ActionResult> {
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword) {
    return {
      ok: false,
      error: "Konfigurasi ADMIN_PASSWORD di server belum diatur.",
    };
  }

  if (!password || password !== adminPassword) {
    return { ok: false, error: "Kata sandi admin salah." };
  }

  try {
    await setAdminSession();
    revalidatePath("/admin");
    revalidatePath("/admin/siswa");
    return { ok: true, message: "Berhasil masuk sebagai admin." };
  } catch {
    return {
      ok: false,
      error: "Gagal membuat sesi admin. Periksa SESSION_SECRET.",
    };
  }
}

export async function logoutAdminAction(): Promise<void> {
  const cookieStore = await (await import("next/headers")).cookies();
  cookieStore.delete("jurnal_pkl_admin_session");
  revalidatePath("/admin");
  revalidatePath("/admin/siswa");
  redirect("/login");
}

// ==========================================
// 2. JURNAL MURID (SESI SERVER, MILIK SENDIRI)
// ==========================================
export async function createJurnalAction(input: {
  tanggal: string;
  kegiatan: string;
  kompetensi: string;
  durasi_jam: number | string;
}): Promise<ActionResult> {
  const student = await getStudentSession();
  if (!student) {
    return {
      ok: false,
      error: "Sesi murid tidak ditemukan. Silakan masuk terlebih dahulu.",
    };
  }

  const parsed = validateJurnalInput(input);
  if (!parsed.ok) {
    return { ok: false, error: parsed.error };
  }

  const { tanggal, kegiatan, kompetensi, durasi_jam } = parsed.data;
  const siswaIdValue = normalizeEntityId(student.siswaId);

  const { data: existing } = await supabaseAdmin
    .from("jurnal")
    .select("id")
    .eq("siswa_id", siswaIdValue)
    .eq("tanggal", tanggal)
    .maybeSingle();

  if (existing) {
    return {
      ok: false,
      error: `Jurnal untuk tanggal ${tanggal} sudah ada. Hanya 1 jurnal per hari yang diperbolehkan.`,
    };
  }

  const { error: insertErr } = await supabaseAdmin.from("jurnal").insert({
    siswa_id: siswaIdValue,
    tanggal,
    kegiatan,
    kompetensi,
    durasi_jam,
    status: "diajukan",
    catatan: null,
  });

  if (insertErr) {
    if (insertErr.code === "23505") {
      return {
        ok: false,
        error: "Jurnal pada tanggal tersebut sudah tercatat.",
      };
    }
    return {
      ok: false,
      error: insertErr.message || "Gagal menyimpan jurnal baru.",
    };
  }

  revalidatePath("/");
  revalidatePath("/jurnal");
  revalidatePath("/admin");
  return {
    ok: true,
    message: "Jurnal harian berhasil disimpan dengan status diajukan.",
  };
}

export async function updateJurnalSiswaAction(input: {
  jurnalId: number | string;
  tanggal: string;
  kegiatan: string;
  kompetensi: string;
  durasi_jam: number | string;
}): Promise<ActionResult> {
  const student = await getStudentSession();
  if (!student) {
    return {
      ok: false,
      error: "Sesi murid tidak ditemukan. Silakan masuk terlebih dahulu.",
    };
  }

  const parsed = validateJurnalInput({
    tanggal: input.tanggal,
    kegiatan: input.kegiatan,
    kompetensi: input.kompetensi,
    durasi_jam: input.durasi_jam,
  });

  if (!parsed.ok) {
    return { ok: false, error: parsed.error };
  }

  if (!isValidEntityId(input.jurnalId)) {
    return { ok: false, error: "ID jurnal tidak valid." };
  }

  const jurnalIdValue = normalizeEntityId(input.jurnalId);
  const siswaIdValue = normalizeEntityId(student.siswaId);

  const { data: currentJurnal, error: fetchErr } = await supabaseAdmin
    .from("jurnal")
    .select("id, siswa_id, status")
    .eq("id", jurnalIdValue)
    .maybeSingle();

  if (fetchErr || !currentJurnal) {
    return { ok: false, error: "Jurnal tidak ditemukan." };
  }

  if (String(currentJurnal.siswa_id) !== String(student.siswaId)) {
    return {
      ok: false,
      error: "Anda hanya dapat mengubah jurnal milik sendiri.",
    };
  }

  if (currentJurnal.status === "disetujui") {
    return {
      ok: false,
      error: "Jurnal yang sudah disetujui terkunci dan tidak dapat diubah.",
    };
  }

  const { error: updateErr } = await supabaseAdmin
    .from("jurnal")
    .update({
      tanggal: parsed.data.tanggal,
      kegiatan: parsed.data.kegiatan,
      kompetensi: parsed.data.kompetensi,
      durasi_jam: parsed.data.durasi_jam,
      status: "diajukan",
      catatan: null,
    })
    .eq("id", jurnalIdValue)
    .eq("siswa_id", siswaIdValue);

  if (updateErr) {
    if (updateErr.code === "23505") {
      return {
        ok: false,
        error: "Sudah ada jurnal lain pada tanggal tersebut.",
      };
    }
    return {
      ok: false,
      error: updateErr.message || "Gagal memperbarui jurnal.",
    };
  }

  revalidatePath("/");
  revalidatePath("/jurnal");
  revalidatePath("/admin");
  return {
    ok: true,
    message:
      "Perubahan jurnal tersimpan, status kembali menjadi diajukan, dan catatan revisi dihapus.",
  };
}

// ==========================================
// 3. AKSI ADMIN (REVIEW JURNAL & KELOLA SISWA)
// ==========================================
export async function reviewJurnalAdminAction(input: {
  jurnalId: number | string;
  status: JurnalStatus;
  catatan?: string | null;
}): Promise<ActionResult> {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return {
      ok: false,
      error: "Akses ditolak. Silakan login sebagai admin terlebih dahulu.",
    };
  }

  const parsed = validateReviewInput(input);
  if (!parsed.ok) {
    return { ok: false, error: parsed.error };
  }

  const jurnalIdValue = normalizeEntityId(parsed.data.jurnalId);

  const { data: existing } = await supabaseAdmin
    .from("jurnal")
    .select("id, status")
    .eq("id", jurnalIdValue)
    .maybeSingle();

  if (!existing) {
    return { ok: false, error: "Data jurnal tidak ditemukan." };
  }

  if (existing.status === "disetujui" && parsed.data.status !== "disetujui") {
    return {
      ok: false,
      error:
        "Jurnal yang sudah disetujui terkunci dan tidak dapat diubah statusnya.",
    };
  }

  const { error: updateErr } = await supabaseAdmin
    .from("jurnal")
    .update({
      status: parsed.data.status,
      catatan: parsed.data.catatan,
    })
    .eq("id", jurnalIdValue);

  if (updateErr) {
    return {
      ok: false,
      error: updateErr.message || "Gagal memperbarui status jurnal.",
    };
  }

  revalidatePath("/");
  revalidatePath("/jurnal");
  revalidatePath("/admin");
  return {
    ok: true,
    message: `Status jurnal diperbarui menjadi "${parsed.data.status}".`,
  };
}

export async function createSiswaAdminAction(input: {
  nama: string;
  kelas: string;
  tempat_pkl: string;
  pembimbing: string;
  kode?: string;
}): Promise<ActionResult> {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return {
      ok: false,
      error: "Akses ditolak. Silakan login sebagai admin terlebih dahulu.",
    };
  }

  const parsed = validateSiswaInput(input);
  if (!parsed.ok) {
    return { ok: false, error: parsed.error };
  }

  let kodeFinal = (parsed.data.kode ?? "").trim().toUpperCase();
  if (!kodeFinal) {
    kodeFinal = generateStudentCode();
  }

  const { error: insertErr } = await supabaseAdmin.from("siswa").insert({
    nama: parsed.data.nama,
    kelas: parsed.data.kelas,
    tempat_pkl: parsed.data.tempat_pkl,
    pembimbing: parsed.data.pembimbing,
    kode: kodeFinal,
  });

  if (insertErr) {
    if (insertErr.code === "23505") {
      return {
        ok: false,
        error: `Kode siswa "${kodeFinal}" sudah digunakan. Silakan coba lagi.`,
      };
    }
    return {
      ok: false,
      error: insertErr.message || "Gagal menambah data siswa.",
    };
  }

  revalidatePath("/");
  revalidatePath("/masuk");
  revalidatePath("/jurnal");
  revalidatePath("/admin/siswa");
  return {
    ok: true,
    message: `Siswa ${parsed.data.nama} berhasil ditambahkan dengan kode ${kodeFinal}.`,
  };
}

export async function deleteSiswaAdminAction(
  siswaId: number | string,
): Promise<ActionResult> {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return {
      ok: false,
      error: "Akses ditolak. Silakan login sebagai admin terlebih dahulu.",
    };
  }

  if (!isValidEntityId(siswaId)) {
    return { ok: false, error: "ID siswa tidak valid." };
  }

  const siswaIdValue = normalizeEntityId(siswaId);

  const { count, error: countErr } = await supabaseAdmin
    .from("jurnal")
    .select("id", { count: "exact", head: true })
    .eq("siswa_id", siswaIdValue);

  if (countErr) {
    return {
      ok: false,
      error: "Gagal memeriksa riwayat jurnal siswa.",
    };
  }

  if ((count ?? 0) > 0) {
    return {
      ok: false,
      error: "Siswa yang sudah memiliki jurnal tidak dapat dihapus.",
    };
  }

  const { error: delErr } = await supabaseAdmin
    .from("siswa")
    .delete()
    .eq("id", siswaIdValue);

  if (delErr) {
    return {
      ok: false,
      error: delErr.message || "Gagal menghapus data siswa.",
    };
  }

  revalidatePath("/");
  revalidatePath("/masuk");
  revalidatePath("/jurnal");
  revalidatePath("/admin/siswa");
  return {
    ok: true,
    message: "Data siswa berhasil dihapus.",
  };
}
