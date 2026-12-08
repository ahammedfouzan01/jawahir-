"use client";

import { useEffect, useMemo, useState } from "react";
import { Send, CheckCircle2, AlertCircle, Loader2, Link2 } from "lucide-react";

type House = { id: string; name: string; colorPrimary: string };
type Program = { id: string; title: string; eventDate: string | null; category: string };

export default function TeamPortalForm() {
  const [houses, setHouses] = useState<House[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    name: "",
    chestNumber: "",
    teamId: "",
    eventId: "",
    projectUrl: "",
    submittedBy: "",
    note: "",
  });
  const [status, setStatus] = useState<"idle" | "sending" | "ok" | "error">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/refs", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setHouses(Array.isArray(d.houses) ? d.houses : []);
        setPrograms(Array.isArray(d.programs) ? d.programs : []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const set = (k: keyof typeof form) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const grouped = useMemo(() => {
    const map = new Map<string, Program[]>();
    for (const p of programs) {
      const key = p.category || "Programs";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(p);
    }
    return [...map.entries()];
  }, [programs]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("sending");
    setError("");
    try {
      const res = await fetch("/api/team-submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Submission failed");
      setStatus("ok");
      setForm({ name: "", chestNumber: "", teamId: "", eventId: "", projectUrl: "", submittedBy: "", note: "" });
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Submission failed");
    }
  };

  const inputCls =
    "w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-sm font-semibold text-midnight outline-none transition placeholder:font-medium placeholder:text-slate-400 focus:border-royal focus:ring-4 focus:ring-royal/10";
  const labelCls = "mb-1.5 block text-[11.5px] font-extrabold tracking-widest text-slate-500";

  if (status === "ok") {
    return (
      <div className="rounded-3xl border border-emerald-200 bg-emerald-50 p-8 text-center sm:p-10">
        <CheckCircle2 size={46} className="mx-auto text-emerald-500" />
        <h3 className="mt-4 text-xl font-extrabold text-midnight">Entry published</h3>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
          Your entry has been sent to the organising committee. It now appears in
          the admin Team Assignment panel as <strong>pending</strong>, where your
          house will be assigned.
        </p>
        <button
          onClick={() => setStatus("idle")}
          className="mt-6 rounded-xl bg-midnight px-6 py-2.5 text-sm font-extrabold text-white"
        >
          Publish another entry
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="tp-name" className={labelCls}>FULL NAME *</label>
          <input id="tp-name" className={inputCls} placeholder="Your name" value={form.name} onChange={set("name")} required minLength={2} />
        </div>
        <div>
          <label htmlFor="tp-chest" className={labelCls}>CHEST NUMBER</label>
          <input id="tp-chest" className={inputCls} placeholder="e.g. A-101" value={form.chestNumber} onChange={set("chestNumber")} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="tp-house" className={labelCls}>HOUSE</label>
          <select id="tp-house" className={inputCls} value={form.teamId} onChange={set("teamId")}>
            <option value="">— Let the committee assign —</option>
            {houses.map((h) => (
              <option key={h.id} value={h.id}>{h.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="tp-program" className={labelCls}>PROGRAM *</label>
          <select id="tp-program" className={inputCls} value={form.eventId} onChange={set("eventId")} required disabled={loading}>
            <option value="">{loading ? "Loading programs…" : "— Select a program —"}</option>
            {grouped.map(([cat, list]) => (
              <optgroup key={cat} label={cat}>
                {list.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}{p.eventDate ? ` · ${p.eventDate}` : ""}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="tp-project" className={labelCls}>PROJECT LINK (OPTIONAL)</label>
          <div className="relative">
            <Link2 size={15} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input id="tp-project" className={`${inputCls} pl-10`} placeholder="https://…" value={form.projectUrl} onChange={set("projectUrl")} />
          </div>
        </div>
        <div>
          <label htmlFor="tp-by" className={labelCls}>PUBLISHED BY</label>
          <input id="tp-by" className={inputCls} placeholder="Your email or phone" value={form.submittedBy} onChange={set("submittedBy")} />
        </div>
      </div>

      <div>
        <label htmlFor="tp-note" className={labelCls}>NOTE TO THE COMMITTEE</label>
        <textarea id="tp-note" rows={3} className={`${inputCls} resize-none`} placeholder="Anything the committee should know?" value={form.note} onChange={set("note")} />
      </div>

      {status === "error" && (
        <p role="alert" className="flex items-center gap-2 rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600">
          <AlertCircle size={16} /> {error}
        </p>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <button
          type="submit"
          disabled={status === "sending" || loading}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-royal to-electric px-8 py-4 text-sm font-extrabold tracking-widest text-white shadow-[0_14px_30px_-10px_rgba(27,107,184,0.7)] transition hover:brightness-110 disabled:opacity-60"
        >
          {status === "sending" ? <Loader2 size={16} className="animate-spin" /> : <Send size={15} />}
          PUBLISH ENTRY
        </button>
        <p className="text-[12px] font-semibold text-greytext">
          The committee receives every published entry instantly.
        </p>
      </div>
    </form>
  );
}
