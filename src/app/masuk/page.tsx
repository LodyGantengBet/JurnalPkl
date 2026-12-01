import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getStudentSession } from "@/lib/session";
import { loginSiswaAction } from "@/app/actions";

type MasukSearchParams = Promise<{
  error?: string;
  next?: string;
  mode?: string;
}>;

function resolveTargetUrl(nextParam?: string, modeParam?: string): string {
  const safeNext =
    nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")
      ? nextParam
      : "/jurnal";

  const mode =
    modeParam === "riwayat" ? "riwayat" : modeParam === "isi" ? "isi" : null;
  if (!mode) {
    return safeNext;
  }

  const separator = safeNext.includes("?") ? "&" : "?";
  return `${safeNext}${separator}mode=${mode}`;
}

async function MasukContent({
  searchParams,
}: {
  searchParams: MasukSearchParams;
}) {
  await connection();

  const params = await searchParams;
  const targetUrl = resolveTargetUrl(params.next, params.mode);

  const currentStudent = await getStudentSession();
  if (currentStudent) {
    redirect(targetUrl);
  }

  const errorMessage = params.error ? decodeURIComponent(params.error) : null;

  return (
    <section className="mx-auto max-w-md px-4 py-10">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <p className="mb-4 text-sm text-slate-600">
          {params.mode === "riwayat"
            ? "Masukkan kode unik siswa (6–12 karakter) untuk melihat riwayat jurnal PKL Anda."
            : "Masukkan kode unik siswa (6–12 karakter) untuk mengisi dan mengakses jurnal PKL Anda."}
        </p>

        {errorMessage && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {errorMessage}
          </div>
        )}

        <form action={loginSiswaAction} className="space-y-4">
          <input type="hidden" name="redirectTo" value={targetUrl} />

          <div>
            <label
              htmlFor="kode"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Kode Siswa
            </label>
            <input
              id="kode"
              name="kode"
              type="text"
              required
              minLength={6}
              maxLength={12}
              autoComplete="off"
              placeholder="Contoh: PKL-A1N1"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase tracking-wider text-slate-900 focus:border-slate-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
          >
            Masuk dengan Kode Siswa
          </button>
        </form>
      </div>
    </section>
  );
}

export default function MasukPage({
  searchParams,
}: {
  searchParams: MasukSearchParams;
}) {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-md items-center justify-between px-4 py-4">
          <h1 className="text-lg font-bold">Masuk Murid PKL</h1>
          <Link
            href="/"
            className="text-sm text-slate-600 hover:text-slate-900"
          >
            Beranda
          </Link>
        </div>
      </header>

      <Suspense
        fallback={
          <section className="mx-auto max-w-md px-4 py-10">
            <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500 shadow-xs">
              Memuat halaman masuk...
            </div>
          </section>
        }
      >
        <MasukContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
