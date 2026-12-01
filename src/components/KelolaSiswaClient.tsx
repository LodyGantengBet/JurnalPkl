"use client";

import { useState, useTransition } from "react";
import { createSiswaAdminAction, deleteSiswaAdminAction } from "@/app/actions";

export interface SiswaRowItem {
  id: string;
  nama: string;
  kelas: string;
  tempat_pkl: string;
  pembimbing: string;
  kode: string;
}

export default function KelolaSiswaClient({
  initialSiswa,
}: {
  initialSiswa: SiswaRowItem[];
}) {
  const [nama, setNama] = useState("");
  const [kelas, setKelas] = useState("");
  const [tempatPkl, setTempatPkl] = useState("");
  const [pembimbing, setPembimbing] = useState("");
  const [kode, setKode] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);

    startTransition(async () => {
      const res = await createSiswaAdminAction({
        nama,
        kelas,
        tempat_pkl: tempatPkl,
        pembimbing,
        ...(kode.trim() ? { kode: kode.trim().toUpperCase() } : {}),
      });

      if (res.ok) {
        setFeedback({ type: "ok", text: res.message ?? "Siswa ditambahkan." });
        setNama("");
        setKelas("");
        setTempatPkl("");
        setPembimbing("");
        setKode("");
      } else {
        setFeedback({
          type: "err",
          text: res.error ?? "Gagal menambah siswa.",
        });
      }
    });
  }

  function handleDelete(id: string, namaSiswa: string) {
    setFeedback(null);
    startTransition(async () => {
      const res = await deleteSiswaAdminAction(id);
      if (res.ok) {
        setFeedback({
          type: "ok",
          text: res.message ?? `Siswa ${namaSiswa} dihapus.`,
        });
      } else {
        setFeedback({
          type: "err",
          text: res.error ?? "Gagal menghapus siswa.",
        });
      }
    });
  }

  async function handleCopyKode(id: string, kodeSiswa: string) {
    try {
      await navigator.clipboard.writeText(kodeSiswa);
      setCopiedId(id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1500);
    } catch {
      setFeedback({
        type: "err",
        text: "Gagal menyalin kode ke clipboard.",
      });
    }
  }

  return (
    <div className="space-y-8">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="mb-4 text-base font-semibold text-slate-900">
          Tambah Siswa PKL Baru
        </h2>

        {feedback && (
          <div
            className={`mb-4 rounded-lg border px-4 py-3 text-sm ${
              feedback.type === "ok"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            {feedback.text}
          </div>
        )}

        <form onSubmit={handleAdd} className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Nama Lengkap
            </label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={40}
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Nama siswa (3-40 huruf)"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Kelas
            </label>
            <input
              type="text"
              required
              value={kelas}
              onChange={(e) => setKelas(e.target.value)}
              placeholder="Mis. XII RPL 1"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Tempat PKL
            </label>
            <input
              type="text"
              required
              value={tempatPkl}
              onChange={(e) => setTempatPkl(e.target.value)}
              placeholder="Nama instansi / perusahaan"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Pembimbing
            </label>
            <input
              type="text"
              required
              value={pembimbing}
              onChange={(e) => setPembimbing(e.target.value)}
              placeholder="Nama guru / pembimbing PKL"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Kode Masuk Siswa (Opsional, 6-12 karakter)
            </label>
            <input
              type="text"
              minLength={6}
              maxLength={12}
              value={kode}
              onChange={(e) => setKode(e.target.value.toUpperCase())}
              placeholder="Kosongkan untuk generate otomatis (mis. PKL-A1N1)"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm uppercase"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={isPending}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {isPending ? "Menyimpan..." : "Simpan Siswa"}
            </button>
          </div>
        </form>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Daftar Siswa ({initialSiswa.length})
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Kode Masuk</th>
                <th className="px-4 py-3">Nama</th>
                <th className="px-4 py-3">Kelas</th>
                <th className="px-4 py-3">Tempat PKL</th>
                <th className="px-4 py-3">Pembimbing</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {initialSiswa.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-4 py-3">
                    <div className="flex items-center gap-2">
                      <code className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800">
                        {s.kode}
                      </code>
                      <button
                        type="button"
                        onClick={() => handleCopyKode(s.id, s.kode)}
                        className="rounded border border-slate-200 px-1.5 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
                      >
                        {copiedId === s.id ? "Tersalin" : "Salin"}
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-medium">{s.nama}</td>
                  <td className="whitespace-nowrap px-4 py-3">{s.kelas}</td>
                  <td className="px-4 py-3">{s.tempat_pkl}</td>
                  <td className="px-4 py-3">{s.pembimbing}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleDelete(s.id, s.nama)}
                      className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                    >
                      Hapus
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
