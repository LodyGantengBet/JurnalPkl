import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { isAdminAuthenticated } from "@/lib/session";
import FormLoginAdmin from "@/components/FormLoginAdmin";

async function LoginGate() {
  await connection();
  if (await isAdminAuthenticated()) {
    redirect("/admin");
  }
  return <FormLoginAdmin />;
}

export default function LoginAdminPage() {
  return (
    <main className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-md items-center justify-between px-4 py-4">
          <h1 className="text-base font-bold">Login Admin PKL</h1>
          <Link
            href="/"
            className="text-sm text-slate-600 hover:text-slate-900"
          >
            ← Beranda
          </Link>
        </div>
      </header>

      <section className="mx-auto flex w-full max-w-md flex-1 items-center px-4 py-10">
        <div className="w-full rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <p className="mb-5 text-xs text-slate-500">
            Masuk untuk meninjau jurnal siswa, memberi catatan, dan mengelola
            data peserta PKL.
          </p>
          <Suspense
            fallback={
              <div className="text-sm text-slate-500">
                Memeriksa sesi admin...
              </div>
            }
          >
            <LoginGate />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
