import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { getStudentSession } from "@/lib/session";
import { logoutSiswaAction } from "@/app/actions";
import FormJurnalSiswa, {
  type ExistingJurnalItem,
} from "@/components/FormJurnalSiswa";

type JurnalSearchParams = Promise<{
  baru?: string;
  edit?: string;
  mode?: string;
}>;

interface JurnalPageProps {
  searchParams: JurnalSearchParams;
}

interface JurnalRow {
  id: string | number;
  tanggal: string;
  kegiatan: string;
  kompetensi: string;
  durasi_jam: number;
  status: "diajukan" | "disetujui" | "revisi";
  catatan: string | null;
}

async function JurnalSiswaContent({
  searchParams,
}: {
  searchParams: JurnalSearchParams;
}) {
  await connection();
  const student = await getStudentSession();
  if (!student) {
    redirect("/masuk");
  }

  const resolvedParams = await searchParams;
  const editId = (resolvedParams?.edit ?? "").trim();
  const showNewForm =
    !editId && (resolvedParams?.baru === "1" || resolvedParams?.mode === "isi");

  const { data: siswaData } = await supabaseAdmin
    .from("siswa")
    .select("id, nama, kelas, tempat_pkl, pembimbing, kode")
    .eq("id", student.siswaId)
    .maybeSingle();

  const { data: rows, error: jurnalErr } = await supabaseAdmin
    .from("jurnal")
    .select("id, tanggal, kegiatan, kompetensi, durasi_jam, status, catatan")
    .eq("siswa_id", student.siswaId)
    .order("tanggal", { ascending: false });

  const jurnalList = (rows ?? []) as JurnalRow[];
  const editingItem: ExistingJurnalItem | null = editId
    ? (jurnalList.find(
        (item) => String(item.id) === editId && item.status !== "disetujui",
      ) ?? null)
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            {siswaData?.nama ?? student.nama}
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Kode:{" "}
            <span className="font-mono font-semibold text-slate-800">
              {siswaData?.kode ?? student.kode}
            </span>
            {siswaData?.kelas ? ` · Kelas: ${siswaData.kelas}` : ""}
            {siswaData?.tempat_pkl
              ? ` · Tempat PKL: ${siswaData.tempat_pkl}`
              : ""}
            {siswaData?.pembimbing
              ? ` · Pembimbing: ${siswaData.pembimbing}`
              : ""}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {editingItem ? (
            <Link
              href="/jurnal?mode=riwayat"
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Batal Edit
            </Link>
          ) : (
            <Link
              href={showNewForm ? "/jurnal?mode=riwayat" : "/jurnal?mode=isi"}
              className="rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700"
            >
              {showNewForm ? "Lihat Riwayat" : "+ Isi Jurnal"}
            </Link>
          )}
        </div>
      </div>

      {jurnalErr && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          Gagal memuat jurnal: {jurnalErr.message}
        </div>
      )}

      {(showNewForm || editingItem) && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <h3 className="mb-4 text-base font-semibold text-slate-900">
            {editingItem ? "Revisi Jurnal Harian" : "Form Jurnal Harian Baru"}
          </h3>
          <FormJurnalSiswa
            key={editingItem ? `edit-${editingItem.id}` : "new-jurnal"}
            initialJurnal={editingItem}
          />
        </div>
      )}

      {jurnalList.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Belum ada entri jurnal. Klik <strong>+ Isi Jurnal</strong> untuk
          menambahkan jurnal harian pertama kamu.
        </div>
      ) : (
        <div className="space-y-4">
          {jurnalList.map((item) => (
            <article
              key={String(item.id)}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-semibold text-slate-900">
                  {item.tanggal}{" "}
                  <span className="font-normal text-slate-500">
                    · {item.durasi_jam} jam
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-700">
                    {item.status}
                  </span>
                  {item.status !== "disetujui" && (
                    <Link
                      href={`/jurnal?edit=${encodeURIComponent(String(item.id))}`}
                      className="text-xs font-medium text-blue-600 hover:underline"
                    >
                      Edit Jurnal
                    </Link>
                  )}
                </div>
              </div>

              <div className="mt-2.5 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                <span className="font-medium text-slate-700">Kompetensi:</span>{" "}
                {item.kompetensi}
              </div>

              <p className="mt-3 text-sm text-slate-700">{item.kegiatan}</p>

              {item.catatan && (
                <div className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  Catatan admin: {item.catatan}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default function JurnalSiswaPage({ searchParams }: JurnalPageProps) {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4">
          <h1 className="text-lg font-bold">Jurnal Harian PKL</h1>
          <div className="flex items-center gap-3 text-sm">
            <Link href="/" className="text-slate-600 hover:text-slate-900">
              Beranda
            </Link>
            <form action={logoutSiswaAction}>
              <button
                type="submit"
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Keluar
              </button>
            </form>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-4xl px-4 py-8">
        <Suspense
          fallback={
            <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
              Memuat jurnal siswa...
            </div>
          }
        >
          <JurnalSiswaContent searchParams={searchParams} />
        </Suspense>
      </section>
    </main>
  );
}
