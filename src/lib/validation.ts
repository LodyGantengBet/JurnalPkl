export type JurnalStatus = "diajukan" | "disetujui" | "revisi";

export interface ValidationResult<T> {
  ok: true;
  data: T;
}

export interface ValidationError {
  ok: false;
  error: string;
}

export type ParseResult<T> = ValidationResult<T> | ValidationError;

export interface SiswaInput {
  nama: string;
  kelas: string;
  tempat_pkl: string;
  pembimbing: string;
  kode?: string;
}

export interface ParsedSiswaInput {
  nama: string;
  kelas: string;
  tempat_pkl: string;
  pembimbing: string;
  kode?: string;
}

export interface JurnalInput {
  tanggal: string;
  kegiatan: string;
  kompetensi: string;
  durasi_jam: number | string;
}

export interface ParsedJurnalInput {
  tanggal: string;
  kegiatan: string;
  kompetensi: string;
  durasi_jam: number;
}

export interface ReviewJurnalInput {
  jurnalId: number | string;
  status: JurnalStatus;
  catatan?: string | null;
}

export interface ParsedReviewJurnalInput {
  jurnalId: number | string;
  status: JurnalStatus;
  catatan: string | null;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function normalizeEntityId(id: number | string): number | string | null {
  if (typeof id === "number") {
    return Number.isInteger(id) && id > 0 ? id : null;
  }

  const str = String(id ?? "").trim();
  if (!str) return null;

  if (UUID_REGEX.test(str)) {
    return str;
  }

  const num = Number(str);
  if (Number.isInteger(num) && num > 0 && String(num) === str) {
    return num;
  }

  return null;
}

function formatDateWIB(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value ?? "";
  const month = parts.find((p) => p.type === "month")?.value ?? "";
  const day = parts.find((p) => p.type === "day")?.value ?? "";
  return `${year}-${month}-${day}`;
}

function parseIsoDateOnly(dateStr: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return dt;
}

export function validateSiswaInput(
  input: SiswaInput,
): ParseResult<ParsedSiswaInput> {
  const nama = (input.nama ?? "").trim();
  const kelas = (input.kelas ?? "").trim();
  const tempat_pkl = (input.tempat_pkl ?? "").trim();
  const pembimbing = (input.pembimbing ?? "").trim();
  const rawKode = (input.kode ?? "").trim().toUpperCase();

  if (nama.length < 3 || nama.length > 40) {
    return { ok: false, error: "Nama siswa harus terdiri dari 3–40 huruf." };
  }
  if (!kelas) {
    return { ok: false, error: "Kelas siswa wajib diisi." };
  }
  if (!tempat_pkl) {
    return { ok: false, error: "Tempat PKL wajib diisi." };
  }
  if (!pembimbing) {
    return { ok: false, error: "Nama pembimbing wajib diisi." };
  }
  if (rawKode && (rawKode.length < 6 || rawKode.length > 12)) {
    return {
      ok: false,
      error: "Kode siswa harus terdiri dari 6–12 karakter.",
    };
  }

  return {
    ok: true,
    data: {
      nama,
      kelas,
      tempat_pkl,
      pembimbing,
      ...(rawKode ? { kode: rawKode } : {}),
    },
  };
}

export function validateJurnalInput(
  input: JurnalInput,
): ParseResult<ParsedJurnalInput> {
  const tanggal = (input.tanggal ?? "").trim();
  const kegiatan = (input.kegiatan ?? "").trim();
  const kompetensi = (input.kompetensi ?? "").trim();
  const durasiNum = Number(input.durasi_jam);

  const parsedTanggal = parseIsoDateOnly(tanggal);
  if (!parsedTanggal) {
    return {
      ok: false,
      error: "Format tanggal tidak valid (gunakan YYYY-MM-DD).",
    };
  }

  const todayStr = formatDateWIB(new Date());
  const todayUtc = parseIsoDateOnly(todayStr)!;
  const minAllowedUtc = new Date(todayUtc.getTime());
  minAllowedUtc.setUTCDate(minAllowedUtc.getUTCDate() - 7);

  if (parsedTanggal.getTime() > todayUtc.getTime()) {
    return {
      ok: false,
      error: "Tanggal jurnal tidak boleh melebihi hari ini.",
    };
  }

  if (parsedTanggal.getTime() < minAllowedUtc.getTime()) {
    return {
      ok: false,
      error: "Tanggal jurnal paling jauh 7 hari ke belakang dari hari ini.",
    };
  }

  if (kegiatan.length < 30 || kegiatan.length > 500) {
    return {
      ok: false,
      error: "Uraian kegiatan harus terdiri dari 30–500 huruf.",
    };
  }

  if (kompetensi.length < 3 || kompetensi.length > 60) {
    return {
      ok: false,
      error: "Kompetensi harus terdiri dari 3–60 huruf.",
    };
  }

  if (!Number.isInteger(durasiNum) || durasiNum < 1 || durasiNum > 10) {
    return {
      ok: false,
      error: "Durasi jam harus berupa bilangan bulat antara 1 sampai 10.",
    };
  }

  return {
    ok: true,
    data: {
      tanggal,
      kegiatan,
      kompetensi,
      durasi_jam: durasiNum,
    },
  };
}

export function validateReviewInput(
  input: ReviewJurnalInput,
): ParseResult<ParsedReviewJurnalInput> {
  const normalizedId = normalizeEntityId(input.jurnalId);
  if (normalizedId === null) {
    return { ok: false, error: "ID jurnal tidak valid." };
  }

  const allowedStatuses: JurnalStatus[] = ["diajukan", "disetujui", "revisi"];
  if (!allowedStatuses.includes(input.status)) {
    return { ok: false, error: "Status review tidak valid." };
  }

  const catatanTrimmed = (input.catatan ?? "").trim();

  if (input.status === "revisi" && catatanTrimmed.length < 5) {
    return {
      ok: false,
      error: "Catatan revisi wajib diisi minimal 5 huruf.",
    };
  }

  return {
    ok: true,
    data: {
      jurnalId: normalizedId,
      status: input.status,
      catatan:
        input.status === "revisi" ? catatanTrimmed : catatanTrimmed || null,
    },
  };
}
