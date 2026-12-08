"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Users,
  Plus,
  Loader2,
  Trash2,
  Pencil,
  X,
  KeyRound,
  CheckCircle2,
  Eye,
  EyeOff,
  Copy,
} from "lucide-react";

type Account = {
  id: string;
  teamId: string;
  username: string;
  displayName: string;
  isActive: boolean;
  lastLoginAt: string | null;
  teamName: string | null;
  teamSlug: string | null;
};

type House = { id: string; name: string; slug: string };

export default function TeamAccountsPanel({ onGoToTeamConsole }: { onGoToTeamConsole?: () => void }) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [houses, setHouses] = useState<House[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [banner, setBanner] = useState("");

  const [modal, setModal] = useState<
    | { mode: "add"; teamId: string; username: string; password: string; displayName: string; isActive: boolean }
    | { mode: "edit"; id: string; teamId: string; username: string; password: string; displayName: string; isActive: boolean }
    | null
  >(null);
  const [showPw, setShowPw] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/team-accounts", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not load team logins");
      setAccounts(data.accounts ?? []);
      setHouses(data.houses ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load team logins");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const flash = (m: string) => {
    setBanner(m);
    setTimeout(() => setBanner(""), 3500);
  };

  const save = async () => {
    if (!modal) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/admin/team-accounts", {
        method: modal.mode === "add" ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          modal.mode === "add"
            ? {
                teamId: modal.teamId,
                username: modal.username,
                password: modal.password,
                displayName: modal.displayName,
                isActive: modal.isActive,
              }
            : {
                id: modal.id,
                teamId: modal.teamId,
                username: modal.username,
                password: modal.password || undefined,
                displayName: modal.displayName,
                isActive: modal.isActive,
              }
        ),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save the login");
      setModal(null);
      flash(modal.mode === "add" ? "Team login created." : "Team login updated.");
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save the login");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this team login? The team will lose console access.")) return;
    const res = await fetch(`/api/admin/team-accounts?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      flash("Team login deleted.");
      load();
    }
  };

  const toggleActive = async (a: Account) => {
    await fetch("/api/admin/team-accounts", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: a.id, isActive: !a.isActive }),
    });
    load();
  };

  const generate = () => {
    const chars = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let out = "";
    for (let i = 0; i < 10; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
  };

  const inputCls =
    "w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-midnight outline-none transition focus:border-royal focus:ring-4 focus:ring-royal/10";
  const labelCls = "mb-1.5 block text-[11px] font-extrabold tracking-widest text-slate-500";

  return (
    <div className="rounded-[24px] border border-slate-200 bg-white p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-royal/10 px-3 py-1 text-[10.5px] font-extrabold tracking-widest text-royal">
            <Users size={13} /> TEAM CONSOLE ACCESS
          </span>
          <h2 className="mt-2 text-xl font-extrabold text-midnight">
            Team usernames &amp; passwords
          </h2>
          <p className="mt-1 max-w-2xl text-xs font-semibold leading-relaxed text-greytext">
            Issue a login to each house. Team leaders sign in at
            <span className="font-extrabold text-midnight"> /team-console</span> to
            publish their program entries, add project links and manage their squad.
            They can never change another house&apos;s data.
          </p>
        </div>
        <button
          onClick={() =>
            setModal({
              mode: "add",
              teamId: houses[0]?.id ?? "",
              username: "",
              password: generate(),
              displayName: "",
              isActive: true,
            })
          }
          className="inline-flex items-center gap-1.5 rounded-xl bg-midnight px-4 py-2.5 text-[13px] font-extrabold text-white transition hover:bg-deepnavy"
        >
          <Plus size={15} /> ADD TEAM LOGIN
        </button>
      </div>

      {banner && (
        <p className="mt-4 flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700">
          <CheckCircle2 size={16} /> {banner}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600">
          {error}
        </p>
      )}

      {loading ? (
        <div className="grid place-items-center py-14">
          <Loader2 className="animate-spin text-royal" size={26} />
        </div>
      ) : accounts.length === 0 ? (
        <div className="mt-5 rounded-2xl bg-mist p-8 text-center">
          <KeyRound className="mx-auto text-royal" size={26} />
          <p className="mt-3 text-sm font-extrabold text-midnight">No team logins yet</p>
          <p className="mt-1 text-[13px] font-semibold text-greytext">
            Add a username and password for ALPHA and BETA to unlock the Team Console.
          </p>
        </div>
      ) : (
        <div className="mt-5 space-y-2.5">
          {accounts.map((a) => (
            <div
              key={a.id}
              className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-100 px-4 py-3"
            >
              <span className="rounded-lg bg-midnight px-2.5 py-1 text-[10.5px] font-extrabold tracking-widest text-cream">
                {a.teamName ?? "HOUSE"}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-extrabold text-midnight">
                  {a.username}
                </p>
                <p className="truncate text-xs font-semibold text-greytext">
                  {a.displayName || a.teamName}
                  {a.lastLoginAt
                    ? ` · last sign-in ${new Date(a.lastLoginAt).toLocaleDateString()}`
                    : " · never signed in"}
                </p>
              </div>
              <button
                onClick={() => toggleActive(a)}
                className={`rounded-full px-3 py-1 text-[10px] font-extrabold uppercase ${
                  a.isActive
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-slate-200 text-slate-500"
                }`}
              >
                {a.isActive ? "Active" : "Disabled"}
              </button>
              <button
                onClick={() =>
                  setModal({
                    mode: "edit",
                    id: a.id,
                    teamId: a.teamId,
                    username: a.username,
                    password: "",
                    displayName: a.displayName,
                    isActive: a.isActive,
                  })
                }
                className="grid h-9 w-9 place-items-center rounded-xl bg-mist text-royal hover:bg-royal hover:text-white"
                aria-label="Edit login"
              >
                <Pencil size={14} />
              </button>
              <button
                onClick={() => remove(a.id)}
                className="grid h-9 w-9 place-items-center rounded-xl bg-red-50 text-red-500 hover:bg-red-500 hover:text-white"
                aria-label="Delete login"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      {onGoToTeamConsole && (
        <button
          onClick={onGoToTeamConsole}
          className="mt-5 text-[12px] font-extrabold tracking-widest text-royal hover:underline"
        >
          OPEN THE TEAM CONSOLE →
        </button>
      )}

      {modal && (
        <div
          className="fixed inset-0 z-[80] flex items-end justify-center bg-midnight/65 p-0 backdrop-blur-sm sm:items-center sm:p-6"
          onClick={() => !saving && setModal(null)}
        >
          <div
            className="w-full max-w-md rounded-t-[28px] bg-white p-6 sm:rounded-[28px]"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-midnight">
                {modal.mode === "add" ? "Add team login" : "Edit team login"}
              </h3>
              <button
                onClick={() => setModal(null)}
                className="grid h-9 w-9 place-items-center rounded-xl bg-mist text-slate-500"
                aria-label="Close"
              >
                <X size={17} />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label className={labelCls}>HOUSE</label>
                <select
                  className={inputCls}
                  value={modal.teamId}
                  onChange={(e) => setModal({ ...modal, teamId: e.target.value })}
                >
                  <option value="">— Select house —</option>
                  {houses.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>USERNAME</label>
                <input
                  className={inputCls}
                  value={modal.username}
                  onChange={(e) => setModal({ ...modal, username: e.target.value })}
                  placeholder="e.g. alpha-team"
                  autoComplete="off"
                />
              </div>
              <div>
                <label className={labelCls}>
                  {modal.mode === "add" ? "PASSWORD" : "NEW PASSWORD (leave blank to keep)"}
                </label>
                <div className="relative">
                  <input
                    className={`${inputCls} pr-24`}
                    type={showPw ? "text" : "password"}
                    value={modal.password}
                    onChange={(e) => setModal({ ...modal, password: e.target.value })}
                    placeholder="at least 6 characters"
                    autoComplete="new-password"
                  />
                  <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setShowPw((v) => !v)}
                      className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:text-royal"
                      aria-label={showPw ? "Hide password" : "Show password"}
                    >
                      {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setModal({ ...modal, password: generate() })}
                      className="rounded-lg bg-mist px-2 py-1.5 text-[10.5px] font-extrabold text-royal"
                    >
                      GENERATE
                    </button>
                  </div>
                </div>
                {modal.password && (
                  <button
                    type="button"
                    onClick={() => navigator.clipboard?.writeText(modal.password)}
                    className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-extrabold text-royal hover:underline"
                  >
                    <Copy size={11} /> Copy password
                  </button>
                )}
              </div>
              <div>
                <label className={labelCls}>DISPLAY NAME (OPTIONAL)</label>
                <input
                  className={inputCls}
                  value={modal.displayName}
                  onChange={(e) => setModal({ ...modal, displayName: e.target.value })}
                  placeholder="e.g. ALPHA House Captain"
                />
              </div>
              <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3">
                <input
                  type="checkbox"
                  checked={modal.isActive}
                  onChange={(e) => setModal({ ...modal, isActive: e.target.checked })}
                  className="h-5 w-5 accent-[#1b6bb8]"
                />
                <span className="text-sm font-extrabold text-midnight">
                  Login is active
                </span>
              </label>
            </div>

            {error && (
              <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600">
                {error}
              </p>
            )}

            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setModal(null)}
                className="flex-1 rounded-2xl border border-slate-200 px-4 py-3.5 text-sm font-extrabold text-slate-600"
              >
                CANCEL
              </button>
              <button
                onClick={save}
                disabled={saving}
                className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-royal to-electric px-4 py-3.5 text-sm font-extrabold tracking-widest text-white disabled:opacity-60"
              >
                {saving && <Loader2 size={15} className="animate-spin" />}
                {modal.mode === "add" ? "CREATE LOGIN" : "SAVE"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
