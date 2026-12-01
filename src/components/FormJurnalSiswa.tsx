"use client";

import { useState, useTransition } from "react";
import { createJurnalAction, updateJurnalSiswaAction } from "@/app/actions";

export interface ExistingJurnalItem {
  id: string | number;
  tanggal: string;
  kegiatan: string;
  kompetensi?: string;
  durasi_jam?: number;
  status: "diajukan" | "disetujui" | "revisi" | "pending";
  catatan?: string | null;
  catatan_admin?: string | null;
}

interface FormJurnalSiswaProps {
  initialJurnal?: ExistingJurnalItem | null;
}

export default function FormJurnalSiswa({
  initialJurnal = null,
}: FormJurnalSiswaProps) {
  const today = new Date().toISOString().slice(0, 10);
  const isEditing = Boolean(initialJurnal);

  const [tanggal, setTanggal] = useState(initialJurnal?.tanggal ?? today);
  const [kompetensi, setKompetensi] = useState(initialJurnal?.kompetensi ?? "");
  const [durasiJam, setDurasiJam] = useState<string>(
    initialJurnal?.durasi_jam !== undefined
      ? String(initialJurnal.durasi_jam)
      : "8",
  );
  const [kegiatan, setKegiatan] = useState(initialJurnal?.kegiatan ?? "");
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);

    startTransition(async () => {
      const res =
        isEditing && initialJurnal
          ? await updateJurnalSiswaAction({
              jurnalId: initialJurnal.id,
              tanggal,
              kegiatan,
              kompetensi,
              durasi_jam: durasiJam,
            })
          : await createJurnalAction({
              tanggal,
              kegiatan,
              kompetensi,
              durasi_jam: durasiJam,
            });

      if (res.ok) {
        setFeedback({ type: "ok", text: res.message ?? "Berhasil disimpan." });
        if (!isEditing) {
          setKegiatan("");
          setKompetensi("");
          setDurasiJam("8");
        }
      } else {
        setFeedback({ type: "err", text: res.error ?? "Terjadi kesalahan." });
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {feedback && (
        <div
          className={`rounded-lg border px-4 py-3 text-sm ${
            feedback.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Tanggal Kegiatan
          </label>
          <input
            type="date"
            required
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Durasi (Jam)
          </label>
          <input
            type="number"
            required
            min={1}
            max={24}
            value={durasiJam}
            onChange={(e) => setDurasiJam(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">
          Kompetensi / Topik
        </label>
        <input
          type="text"
          required
          value={kompetensi}
          onChange={(e) => setKompetensi(e.target.value)}
          placeholder="Contoh: Pengembangan antarmuka dan integrasi database"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">
          Uraian Kegiatan (10–2000 karakter)
        </label>
        <textarea
          rows={5}
          required
          minLength={10}
          maxLength={2000}
          value={kegiatan}
          onChange={(e) => setKegiatan(e.target.value)}
          placeholder="Tuliskan pekerjaan atau tugas PKL yang dilakukan hari ini..."
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
        />
      </div>

      <div className="flex items-center justify-end pt-2">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {isPending
            ? "Menyimpan..."
            : isEditing
              ? "Simpan Revisi Jurnal"
              : "Kirim Jurnal Harian"}
        </button>
      </div>
    </form>
  );
}
