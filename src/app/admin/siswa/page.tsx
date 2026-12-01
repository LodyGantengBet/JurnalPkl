import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { isAdminAuthenticated } from "@/lib/session";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { logoutAdminAction } from "@/app/actions";
import KelolaSiswaClient from "@/components/KelolaSiswaClient";

async function AdminSiswaContent() {
  await connection();
  if (!(await isAdminAuthenticated())) {
    redirect("/login");
  }

  const { data, error } = await supabaseAdmin
    .from("siswa")
    .select("id, nis, kode, nama, kelas, tempat_pkl, pembimbing")
    .order("nama", { ascending: true });

  if (error) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
        Gagal memuat data siswa: {error.message}
      </div>
    );
  }

  const siswaList = (data ?? []).map((row) => ({
    ...row,
    id: String(row.id),
  }));

  return <KelolaSiswaClient initialSiswa={siswaList} />;
}

export default function AdminSiswaPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div>
            <h1 className="text-lg font-bold">Kelola Data Siswa PKL</h1>
            <p className="text-xs text-slate-500">
              Tambah peserta PKL, atur kode masuk (6–12 karakter), dan kelola
              pembimbing
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Link
              href="/admin"
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
            >
              Review Jurnal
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
              Memuat data siswa...
            </div>
          }
        >
          <AdminSiswaContent />
        </Suspense>
      </section>
    </main>
  );
}
