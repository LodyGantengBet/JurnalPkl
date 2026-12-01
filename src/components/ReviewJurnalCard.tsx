"use client";

import { useState, useTransition } from "react";
import { reviewJurnalAdminAction } from "@/app/actions";
import type { JurnalStatus } from "@/lib/validation";

export interface AdminJurnalItem {
  id: string | number;
  tanggal: string;
  kegiatan: string;
  kompetensi: string;
  durasi_jam: number;
  status: JurnalStatus;
  catatan: string | null;
  siswa: {
    nama: string;
    kelas: string;
    tempat_pkl: string;
    pembimbing: string;
  } | null;
}

function badgeClass(status: JurnalStatus) {
  if (status === "disetujui")
    return "bg-emerald-100 text-emerald-800 border-emerald-200";
  if (status === "revisi")
    return "bg-amber-100 text-amber-800 border-amber-200";
  return "bg-slate-100 text-slate-700 border-slate-200";
}

export default function ReviewJurnalCard({ item }: { item: AdminJurnalItem }) {
  const [status, setStatus] = useState<JurnalStatus>(item.status);
  const [catatan, setCatatan] = useState(item.catatan ?? "");
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const isLocked = item.status === "disetujui";

  function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);

    startTransition(async () => {
      const res = await reviewJurnalAdminAction({
        jurnalId: item.id,
        status,
        catatan,
      });

      if (res.ok) {
        setFeedback({ type: "ok", text: res.message ?? "Tersimpan." });
      } else {
        setFeedback({ type: "err", text: res.error ?? "Gagal menyimpan." });
      }
    });
  }

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="text-sm font-semibold text-slate-900">
            {item.siswa?.nama ?? "Siswa"} —{" "}
            <span className="font-normal text-slate-600">
              {item.siswa?.kelas ?? "-"} · {item.siswa?.tempat_pkl ?? "-"}
            </span>
          </div>
          <div className="text-xs text-slate-500">
            Pembimbing: {item.siswa?.pembimbing ?? "-"} · Tanggal:{" "}
            {item.tanggal} · Durasi: {item.durasi_jam} jam
          </div>
        </div>
        <span
          className={`rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${badgeClass(
            item.status,
          )}`}
        >
          {item.status}
        </span>
      </div>

      <div className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
        <span className="font-medium text-slate-700">Kompetensi:</span>{" "}
        {item.kompetensi}
      </div>

      <p className="mt-2.5 text-sm text-slate-800">{item.kegiatan}</p>

      <form
        onSubmit={handleSave}
        className="mt-4 border-t border-slate-100 pt-4"
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Status Review
            </label>
            <select
              value={status}
              disabled={isLocked}
              onChange={(e) => setStatus(e.target.value as JurnalStatus)}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden disabled:bg-slate-100"
            >
              {!isLocked && <option value="diajukan">Diajukan</option>}
              <option value="disetujui">Disetujui</option>
              <option value="revisi">Revisi</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Catatan Admin / Pembimbing
            </label>
            <input
              type="text"
              maxLength={1000}
              disabled={isLocked}
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Wajib minimal 5 huruf jika memilih status revisi..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden disabled:bg-slate-100"
            />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          {feedback ? (
            <span
              className={`text-xs font-medium ${
                feedback.type === "ok" ? "text-emerald-700" : "text-rose-700"
              }`}
            >
              {feedback.text}
            </span>
          ) : (
            <span className="text-xs text-slate-400">
              {isLocked
                ? "Jurnal sudah disetujui dan terkunci."
                : "Simpan status dan catatan untuk memperbarui jurnal."}
            </span>
          )}

          {!isLocked && (
            <button
              type="submit"
              disabled={isPending}
              className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {isPending ? "Menyimpan..." : "Simpan Review"}
            </button>
          )}
        </div>
      </form>
    </article>
  );
}
