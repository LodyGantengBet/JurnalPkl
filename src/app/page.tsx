import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

interface JurnalRow {
  id: string;
  tanggal: string;
  kegiatan: string;
  kendala: string | null;
  status: "pending" | "disetujui" | "revisi";
  catatan_admin: string | null;
  siswa:
    | {
        nis: string;
        nama: string;
        kelas: string;
        tempat_pkl: string;
      }
    | {
        nis: string;
        nama: string;
        kelas: string;
        tempat_pkl: string;
      }[]
    | null;
}

function getStatusBadge(status: JurnalRow["status"]) {
  if (status === "disetujui") {
    return "bg-emerald-100 text-emerald-800 border-emerald-200";
  }
  if (status === "revisi") {
    return "bg-amber-100 text-amber-800 border-amber-200";
  }
  return "bg-slate-100 text-slate-700 border-slate-200";
}

async function RekapJurnalContent() {
  await connection();

  const [{ count: totalSiswa }, { data: jurnalList, error }] =
    await Promise.all([
      supabaseAdmin.from("siswa").select("*", { count: "exact", head: true }),
      supabaseAdmin
        .from("jurnal")
        .select(
          "id, tanggal, kegiatan, kendala, status, catatan_admin, siswa(nis, nama, kelas, tempat_pkl)",
        )
        .order("tanggal", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(30),
    ]);

  const rows = (jurnalList ?? []) as JurnalRow[];
  const totalJurnal = rows.length;
  const disetujuiCount = rows.filter((r) => r.status === "disetujui").length;
  const pendingCount = rows.filter((r) => r.status === "pending").length;
  const revisiCount = rows.filter((r) => r.status === "revisi").length;

  return (
    <>
      <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Siswa Terdaftar</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {totalSiswa ?? 0}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">
            Jurnal Ditampilkan
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {totalJurnal}
          </p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-xs">
          <p className="text-xs font-medium text-emerald-700">Disetujui</p>
          <p className="mt-1 text-2xl font-bold text-emerald-800">
            {disetujuiCount}
          </p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 shadow-xs">
          <p className="text-xs font-medium text-amber-700">Pending / Revisi</p>
          <p className="mt-1 text-2xl font-bold text-amber-800">
            {pendingCount + revisiCount}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Catatan Jurnal Terbaru
          </h2>
          <span className="text-xs text-slate-500">Maks. 30 entri terbaru</span>
        </div>

        {error ? (
          <div className="p-6 text-sm text-rose-600">
            Gagal memuat data jurnal: {error.message}
          </div>
        ) : rows.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">
            Belum ada jurnal yang tercatat.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Siswa</th>
                  <th className="px-4 py-3">Tempat PKL</th>
                  <th className="px-4 py-3">Kegiatan</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((item) => {
                  const student = Array.isArray(item.siswa)
                    ? item.siswa[0]
                    : item.siswa;
                  return (
                    <tr
                      key={item.id}
                      className="align-top hover:bg-slate-50/70"
                    >
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-700">
                        {item.tanggal}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">
                          {student?.nama ?? "-"}
                        </div>
                        <div className="text-xs text-slate-500">
                          {student?.nis ?? "-"} · {student?.kelas ?? "-"}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {student?.tempat_pkl ?? "-"}
                      </td>
                      <td className="max-w-md px-4 py-3 text-slate-700">
                        <p className="line-clamp-3">{item.kegiatan}</p>
                        {item.kendala && (
                          <p className="mt-1 text-xs text-slate-500">
                            Kendala: {item.kendala}
                          </p>
                        )}
                        {item.catatan_admin && (
                          <p className="mt-1 text-xs font-medium text-blue-700">
                            Catatan pembimbing: {item.catatan_admin}
                          </p>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span
                          className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${getStatusBadge(
                            item.status,
                          )}`}
                        >
                          {item.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

export default function HomePage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Jurnal PKL
            </h1>
            <p className="text-xs text-slate-500">
              Monitoring &amp; catatan kegiatan harian Praktik Kerja Lapangan
            </p>
          </div>
          <nav className="flex flex-wrap items-center gap-2 text-sm">
            <Link
              href="/masuk?next=/jurnal&mode=isi"
              className="rounded-lg bg-blue-600 px-3.5 py-2 font-medium text-white hover:bg-blue-700"
            >
              Isi Jurnal (Siswa)
            </Link>
            <Link
              href="/masuk?next=/jurnal&mode=riwayat"
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-medium text-slate-700 hover:bg-slate-50"
            >
              Riwayat per NIS
            </Link>
            <Link
              href="/login"
              className="rounded-lg border border-slate-300 bg-slate-900 px-3.5 py-2 font-medium text-white hover:bg-slate-800"
            >
              Login Admin
            </Link>
          </nav>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-4 py-8">
        <Suspense
          fallback={
            <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
              Memuat data jurnal...
            </div>
          }
        >
          <RekapJurnalContent />
        </Suspense>
      </section>
    </main>
  );
}
