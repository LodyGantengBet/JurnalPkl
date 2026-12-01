import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { isAdminAuthenticated } from "@/lib/session";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { logoutAdminAction } from "@/app/actions";
import type { JurnalStatus } from "@/lib/validation";
import ReviewJurnalCard, {
  type AdminJurnalItem,
} from "@/components/ReviewJurnalCard";

interface AdminPageProps {
  searchParams: Promise<{ status?: string }>;
}

type SiswaRelasi = {
  nama: string;
  kelas: string;
  tempat_pkl: string;
  pembimbing: string;
};

async function AdminJurnalContent({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await connection();
  if (!(await isAdminAuthenticated())) {
    redirect("/login");
  }

  const { status: rawStatus } = await searchParams;
  const filterStatus: "semua" | JurnalStatus =
    rawStatus === "diajukan" ||
    rawStatus === "disetujui" ||
    rawStatus === "revisi"
      ? rawStatus
      : "semua";

  let query = supabaseAdmin
    .from("jurnal")
    .select(
      "id, tanggal, kegiatan, kompetensi, durasi_jam, status, catatan, siswa(nama, kelas, tempat_pkl, pembimbing)",
    )
    .order("tanggal", { ascending: false })
    .order("dibuat", { ascending: false });

  if (filterStatus !== "semua") {
    query = query.eq("status", filterStatus);
  }

  const { data, error } = await query;

  const items: AdminJurnalItem[] = (
    (data ?? []) as Array<{
      id: number | string;
      tanggal: string;
      kegiatan: string;
      kompetensi: string;
      durasi_jam: number;
      status: JurnalStatus;
      catatan: string | null;
      siswa: SiswaRelasi | SiswaRelasi[] | null;
    }>
  ).map((row) => ({
    ...row,
    id: String(row.id),
    siswa: Array.isArray(row.siswa) ? (row.siswa[0] ?? null) : row.siswa,
  }));

  return (
    <>
      <div className="mb-6 flex flex-wrap gap-2">
        {(["semua", "diajukan", "revisi", "disetujui"] as const).map((tab) => {
          const active = filterStatus === tab;
          const href = tab === "semua" ? "/admin" : `/admin?status=${tab}`;
          return (
            <Link
              key={tab}
              href={href}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium capitalize ${
                active
                  ? "bg-blue-600 text-white"
                  : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {tab}
            </Link>
          );
        })}
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          Gagal memuat data jurnal: {error.message}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Tidak ada jurnal untuk filter &ldquo;{filterStatus}&rdquo;.
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <ReviewJurnalCard key={String(item.id)} item={item} />
          ))}
        </div>
      )}
    </>
  );
}

export default function AdminJurnalPage({ searchParams }: AdminPageProps) {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div>
            <h1 className="text-lg font-bold">Dasbor Review Jurnal Admin</h1>
            <p className="text-xs text-slate-500">
              Verifikasi dan beri catatan pada jurnal harian siswa
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Link
              href="/admin/siswa"
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
            >
              Kelola Siswa
            </Link>
            <Link
              href="/"
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
            >
              Beranda
            </Link>
            <form action={logoutAdminAction}>
              <button
                type="submit"
                className="rounded-lg bg-slate-900 px-3 py-1.5 font-medium text-white hover:bg-slate-800"
              >
                Keluar
              </button>
            </form>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-4 py-8">
        <Suspense
          fallback={
            <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
              Memuat jurnal admin...
            </div>
          }
        >
          <AdminJurnalContent searchParams={searchParams} />
        </Suspense>
      </section>
    </main>
  );
}
