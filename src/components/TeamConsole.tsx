"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Users,
  Trophy,
  ListPlus,
  Link2,
  Loader2,
  LogOut,
  ShieldCheck,
  Eye,
  EyeOff,
  Trash2,
  Pencil,
  X,
  CheckCircle2,
  Clock,
  Menu,
  Sparkles,
  CalendarDays,
} from "lucide-react";
import { fileToCompressedDataUrl } from "@/lib/imageFile";

type Session = {
  accountId: string;
  username: string;
  teamId: string;
  teamName: string;
  teamSlug: string;
  displayName: string;
};

type Entry = {
  id: string;
  name: string;
  chestNumber: string;
  eventId: string;
  programTitle: string;
  projectUrl: string;
  note: string;
  submissionStatus: string;
  createdAt: string;
};

type Member = {
  id: string;
  name: string;
  role: string;
  note: string;
  isPlaceholder: boolean;
  positionOrder?: number;
};

type Overview = {
  team: {
    session: Session;
    profile: {
      name: string;
      captionName?: string;
      captainName: string;
      viceCaptainName: string;
      colorPrimary: string;
      colorSecondary: string;
      emblem: string;
      motto: string;
    } | null;
    points: number;
    programWins: number;
    first: number;
    second: number;
    third: number;
  };
  results: {
    id: string;
    position: number;
    participantName: string;
    chestNumber: string;
    score: string;
    grade: string;
    points: number;
    program: string;
  }[];
  bonusPoints: { id: string; title: string; points: number; note: string }[];
};

type Program = {
  id: string;
  title: string;
  eventDate: string | null;
  startTime: string;
  venue: string;
  status: string;
  eventType?: string;
};

type Tab = "overview" | "entries" | "squad" | "programs";

export default function TeamConsole() {
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);

  const [login, setLogin] = useState({ username: "", password: "" });
  const [showPw, setShowPw] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState("");

  const [tab, setTab] = useState<Tab>("overview");
  const [navOpen, setNavOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);

  const [entryModal, setEntryModal] = useState<{ mode: "add" | "edit"; data: Partial<Entry> } | null>(null);
  const [memberModal, setMemberModal] = useState<{ mode: "add" | "edit"; data: Partial<Member> } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [banner, setBanner] = useState("");

  const check = useCallback(async () => {
    try {
      const res = await fetch("/api/team/auth", { cache: "no-store" });
      const data = await res.json();
      if (res.ok && data.team) setSession(data.team);
    } catch {
      /* not signed in */
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    check();
  }, [check]);

  const load = useCallback(async (which: Tab) => {
    setLoading(true);
    setError("");
    try {
      if (which === "overview") {
        const res = await fetch("/api/team/crud?resource=session", { cache: "no-store" });
        const data = await res.json();
        if (res.ok) setOverview(data);
        else setError(data.error ?? "Could not load your console.");
      }
      if (which === "entries") {
        const res = await fetch("/api/team/crud?resource=entries", { cache: "no-store" });
        const data = await res.json();
        setEntries(res.ok ? data.data ?? [] : []);
      }
      if (which === "squad") {
        const res = await fetch("/api/team/crud?resource=members", { cache: "no-store" });
        const data = await res.json();
        setMembers(res.ok ? data.data ?? [] : []);
      }
      if (which === "programs") {
        const res = await fetch("/api/team/crud?resource=programs", { cache: "no-store" });
        const data = await res.json();
        setPrograms(res.ok ? data.data ?? [] : []);
      }
    } catch {
      setError("Could not load your console.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (session) {
      load(tab);
      if (programs.length === 0) load("programs");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, tab]);

  const doLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError("");
    try {
      const res = await fetch("/api/team/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(login),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Login failed");
      setSession(data.team);
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoggingIn(false);
    }
  };

  const logout = async () => {
    await fetch("/api/team/auth", { method: "DELETE" });
    setSession(null);
    setOverview(null);
    setEntries([]);
    setMembers([]);
  };

  const flash = (msg: string) => {
    setBanner(msg);
    setTimeout(() => setBanner(""), 3000);
  };

  const saveEntry = async () => {
    if (!entryModal) return;
    setSaving(true);
    setError("");
    try {
      const isEdit = entryModal.mode === "edit";
      const res = await fetch(
        isEdit
          ? `/api/team/crud?resource=entries&id=${entryModal.data.id}`
          : "/api/team/crud?resource=entries",
        {
          method: isEdit ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(entryModal.data),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save the entry");
      setEntryModal(null);
      load("entries");
      flash(isEdit ? "Candidate updated." : "Candidate sent to the admin console.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the entry");
    } finally {
      setSaving(false);
    }
  };

  const saveMember = async () => {
    if (!memberModal) return;
    setSaving(true);
    setError("");
    try {
      const isEdit = memberModal.mode === "edit";
      const res = await fetch(
        isEdit
          ? `/api/team/crud?resource=members&id=${memberModal.data.id}`
          : "/api/team/crud?resource=members",
        {
          method: isEdit ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(memberModal.data),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save the member");
      setMemberModal(null);
      load("squad");
      flash(isEdit ? "Squad member updated." : "Squad member added.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the member");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (resource: "entries" | "members", id: string) => {
    if (!confirm("Remove this record?")) return;
    await fetch(`/api/team/crud?resource=${resource}&id=${id}`, { method: "DELETE" });
    load(resource === "entries" ? "entries" : "squad");
  };

  const inputCls =
    "w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-midnight outline-none transition focus:border-royal focus:ring-4 focus:ring-royal/10";
  const labelCls = "mb-1.5 block text-[11px] font-extrabold tracking-widest text-slate-500";

  /* ── Login ─────────────────────────────────────────── */
  if (!session) {
    return (
      <div className="relative flex min-h-[92vh] items-center justify-center overflow-hidden bg-deepnavy px-4 pb-16 pt-28">
        <div className="poster-paper poster-grain poster-crease poster-filigree absolute inset-0 opacity-95" />
        <div className="relative w-full max-w-md rounded-[28px] border border-cream/20 bg-cream/[0.06] p-8 backdrop-blur-2xl sm:p-10">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-cyan text-deepnavy shadow-xl">
            <Users size={26} />
          </div>
          <p className="font-display mt-3 text-center text-[10.5px] font-bold uppercase tracking-[0.3em] text-cream/70">
            WIDAD FRIENDS PRESENTS
          </p>
          <h1 className="jawahir-wordmark mt-2 text-center text-[38px] leading-none tracking-[0.05em] sm:text-[46px]">
            JAWAHIR
          </h1>
          <p className="aura-script mt-1 text-center text-2xl">Towards Certainity</p>
          <p className="mt-3 text-center text-[10.5px] font-extrabold tracking-[0.28em] text-cream/55">
            TEAM MEMBER SIGN-IN
          </p>

          <form onSubmit={doLogin} className="mt-8 space-y-4">
            <div>
              <label htmlFor="tu" className="mb-1.5 block text-[11px] font-extrabold tracking-widest text-cream/70">
                TEAM NAME (USERNAME)
              </label>
              <input
                id="tu"
                value={login.username}
                onChange={(e) => setLogin({ ...login, username: e.target.value })}
                className="w-full rounded-2xl border border-cream/20 bg-white/10 px-4 py-3.5 text-sm font-bold text-cream outline-none placeholder:text-cream/40 focus:border-cyan"
                placeholder="e.g. ALPHA"
                autoComplete="username"
                required
              />
            </div>
            <div>
              <label htmlFor="tp" className="mb-1.5 block text-[11px] font-extrabold tracking-widest text-cream/70">
                PASSWORD
              </label>
              <div className="relative">
                <input
                  id="tp"
                  type={showPw ? "text" : "password"}
                  value={login.password}
                  onChange={(e) => setLogin({ ...login, password: e.target.value })}
                  className="w-full rounded-2xl border border-cream/20 bg-white/10 px-4 py-3.5 pr-12 text-sm font-bold text-cream outline-none placeholder:text-cream/40 focus:border-cyan"
                  placeholder="••••••••"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-cream/60 hover:text-cream"
                  aria-label={showPw ? "Hide password" : "Show password"}
                >
                  {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>
            {loginError && (
              <p role="alert" className="rounded-2xl bg-red-500/20 px-4 py-3 text-sm font-bold text-red-100">
                {loginError}
              </p>
            )}
            <button
              type="submit"
              disabled={loggingIn}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-cyan px-4 py-4 text-sm font-extrabold tracking-widest text-deepnavy shadow-xl transition hover:brightness-110 disabled:opacity-60"
            >
              {loggingIn && <Loader2 size={16} className="animate-spin" />}
              ENTER TEAM CONSOLE
            </button>
          </form>
          <div className="mt-6 rounded-2xl border border-sun/30 bg-sun/10 p-4 text-center">
            <p className="text-[10px] font-extrabold tracking-[0.22em] text-sun">
              DEFAULT TEAM LOGINS
            </p>
            <p className="mt-1.5 text-[12.5px] font-semibold leading-relaxed text-cream/80">
              Username is your <span className="font-extrabold text-cream">team name</span>, and the
              password is your team name followed by{" "}
              <span className="font-extrabold text-cream">123</span>.
            </p>
            <p className="mt-1.5 font-mono text-[12px] font-bold text-cream">
              ALPHA / ALPHA123 · BETA / BETA123
            </p>
          </div>
        </div>
      </div>
    );
  }

  /* ── Console ───────────────────────────────────────── */
  const profile = overview?.team.profile;
  const accent = profile?.colorPrimary ?? "#1b6bb8";
  const accent2 = profile?.colorSecondary ?? "#2e9be8";

  const TABS: { key: Tab; label: string; icon: typeof Users }[] = [
    { key: "overview", label: "Overview", icon: Trophy },
    { key: "entries", label: "Program Candidates", icon: ListPlus },
    { key: "squad", label: "House Squad", icon: Users },
    { key: "programs", label: "Programs", icon: CalendarDays },
  ];

  return (
    <div className="min-h-[90vh] bg-mist/70 pt-24 sm:pt-28">
      <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        {/* header card */}
        <div className="relative overflow-hidden rounded-[24px] border border-slate-200 bg-white p-5 sm:p-6">
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-1.5"
            style={{ background: `linear-gradient(90deg, ${accent}, ${accent2})` }}
          />
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <span
                className="grid h-14 w-14 place-items-center rounded-2xl text-2xl font-extrabold text-white shadow-lg"
                style={{ background: `linear-gradient(135deg, ${accent}, ${accent2})` }}
              >
                {profile?.emblem ?? session.teamName.charAt(0)}
              </span>
              <div>
                <p className="text-[10.5px] font-extrabold tracking-[0.24em] text-royal">
                  TEAM CONSOLE
                </p>
                <p className="font-display text-xl font-extrabold text-midnight">
                  {session.teamName}
                </p>
                <p className="text-[12px] font-semibold text-greytext">
                  Signed in as {session.username}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setNavOpen((v) => !v)}
                className="inline-flex items-center gap-2 rounded-xl bg-midnight px-4 py-2.5 text-[12px] font-extrabold text-white md:hidden"
              >
                <Menu size={14} /> {TABS.find((t) => t.key === tab)?.label}
              </button>
              <button
                onClick={logout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-[12px] font-extrabold text-slate-600 transition hover:border-red-300 hover:text-red-500"
              >
                <LogOut size={14} /> LOG OUT
              </button>
            </div>
          </div>

          {/* tabs */}
          <div className={`mt-5 flex-wrap gap-1.5 ${navOpen ? "flex" : "hidden md:flex"}`}>
            {TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => {
                  setTab(t.key);
                  setNavOpen(false);
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-[13px] font-extrabold transition ${
                  tab === t.key
                    ? "bg-gradient-to-r from-royal to-electric text-white shadow"
                    : "bg-mist text-slate-600 hover:text-royal"
                }`}
              >
                <t.icon size={15} /> {t.label}
              </button>
            ))}
          </div>
        </div>

        {banner && (
          <p className="mt-4 flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700">
            <CheckCircle2 size={16} /> {banner}
          </p>
        )}
        {error && (
          <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600">
            {error}
          </p>
        )}

        {loading ? (
          <div className="grid place-items-center py-20">
            <Loader2 className="animate-spin text-royal" size={28} />
          </div>
        ) : (
          <div className="mt-5">
            {/* OVERVIEW */}
            {tab === "overview" && (
              <div className="space-y-5">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    { label: "Total points", value: overview?.team.points ?? 0 },
                    { label: "First prize", value: overview?.team.first ?? 0 },
                    { label: "Second prize", value: overview?.team.second ?? 0 },
                    { label: "Third prize", value: overview?.team.third ?? 0 },
                  ].map((s) => (
                    <div key={s.label} className="rounded-2xl border border-slate-200 bg-white p-5">
                      <p className="text-3xl font-extrabold text-midnight">{s.value}</p>
                      <p className="mt-1 text-[10.5px] font-extrabold tracking-[0.18em] text-greytext">
                        {s.label.toUpperCase()}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                  <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white">
                    <div className="flex items-center gap-2 border-b border-slate-100 px-6 py-4">
                      <Trophy size={16} className="text-amber-500" />
                      <h2 className="text-sm font-extrabold text-midnight">My program results</h2>
                    </div>
                    {(overview?.results.length ?? 0) > 0 ? (
                      <ul>
                        {overview!.results.map((r) => (
                          <li key={r.id} className="flex items-center gap-3 border-b border-slate-100 px-6 py-3 last:border-0">
                            <span className="grid h-8 w-8 place-items-center rounded-lg bg-mist text-xs font-extrabold text-royal">
                              {r.position > 0 ? `#${r.position}` : "✦"}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-extrabold text-midnight">
                                {r.program}
                              </p>
                              <p className="truncate text-xs font-semibold text-greytext">
                                {r.participantName}
                                {r.chestNumber ? ` · #${r.chestNumber}` : ""}
                                {r.score ? ` · ${r.score}` : ""}
                              </p>
                            </div>
                            <span className="rounded-full bg-mist px-3 py-1 text-xs font-extrabold text-royal">
                              {r.points >= 0 ? `+${r.points}` : r.points}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="px-6 py-6 text-sm font-semibold text-greytext">
                        No published results yet for your house.
                      </p>
                    )}
                  </div>

                  <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white">
                    <div className="flex items-center gap-2 border-b border-slate-100 px-6 py-4">
                      <Sparkles size={16} className="text-royal" />
                      <h2 className="text-sm font-extrabold text-midnight">House bonus points</h2>
                    </div>
                    {(overview?.bonusPoints.length ?? 0) > 0 ? (
                      <ul>
                        {overview!.bonusPoints.map((b) => (
                          <li key={b.id} className="flex items-center justify-between gap-3 border-b border-slate-100 px-6 py-3 last:border-0">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-extrabold text-midnight">{b.title}</p>
                              {b.note && <p className="truncate text-xs font-semibold text-greytext">{b.note}</p>}
                            </div>
                            <span
                              className={`shrink-0 rounded-full px-3 py-1 text-xs font-extrabold ${
                                b.points < 0 ? "bg-red-50 text-red-600" : "bg-emerald-50 text-emerald-700"
                              }`}
                            >
                              {b.points >= 0 ? `+${b.points}` : b.points}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="px-6 py-6 text-sm font-semibold text-greytext">
                        No bonus or penalty points recorded.
                      </p>
                    )}
                  </div>
                </div>

                <div className="rounded-3xl border border-slate-200 bg-white p-6">
                  <h2 className="text-sm font-extrabold text-midnight">House details</h2>
                  <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                    <div className="flex justify-between gap-3 rounded-xl bg-mist px-4 py-2.5">
                      <dt className="font-bold text-slate-500">Captain</dt>
                      <dd className="font-extrabold text-midnight">
                        {profile?.captainName || "To be announced"}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3 rounded-xl bg-mist px-4 py-2.5">
                      <dt className="font-bold text-slate-500">Vice-captain</dt>
                      <dd className="font-extrabold text-midnight">
                        {profile?.viceCaptainName || "To be announced"}
                      </dd>
                    </div>
                  </dl>
                  <p className="mt-3 text-[12px] font-semibold text-greytext">
                    Need a change to the house profile? Ask the festival admin — house
                    identity and points are managed centrally.
                  </p>
                </div>
              </div>
            )}

            {/* ENTRIES */}
            {tab === "entries" && (
              <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-extrabold text-midnight">
                      Program candidates
                    </h2>
                    <p className="text-[12.5px] font-semibold text-greytext">
                      Add a candidate for any program. Every entry is sent straight to
                      the admin <span className="font-extrabold text-midnight">Team Assignment</span> panel
                      where the committee reviews and confirms it.
                    </p>
                  </div>
                  <button
                    onClick={() => setEntryModal({ mode: "add", data: { name: "", chestNumber: "", eventId: "", projectUrl: "", note: "" } })}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-midnight px-4 py-2.5 text-[13px] font-extrabold text-white"
                  >
                    <ListPlus size={15} /> ADD CANDIDATE
                  </button>
                </div>

                {entries.length === 0 ? (
                  <p className="mt-6 rounded-2xl bg-mist p-8 text-center text-sm font-bold text-greytext">
                    No candidates yet — use “Add Candidate” to register your first
                    program entry. It will appear in the admin console immediately.
                  </p>
                ) : (
                  <div className="mt-5 space-y-2.5">
                    {entries.map((e) => (
                      <div key={e.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-100 px-4 py-3">
                        <span className="rounded-lg bg-midnight px-2.5 py-1 text-[11px] font-extrabold text-cream">
                          {e.chestNumber || "—"}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-extrabold text-midnight">{e.name}</p>
                          <p className="truncate text-xs font-semibold text-greytext">{e.programTitle}</p>
                        </div>
                        {e.projectUrl && (
                          <a
                            href={e.projectUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-royal/10 px-3 py-1.5 text-[11px] font-extrabold text-royal"
                          >
                            <Link2 size={12} /> PROJECT
                          </a>
                        )}
                        <span
                          className={`rounded-full px-3 py-1 text-[10px] font-extrabold uppercase ${
                            e.submissionStatus === "approved"
                              ? "bg-emerald-100 text-emerald-700"
                              : e.submissionStatus === "rejected"
                              ? "bg-slate-200 text-slate-500"
                              : "bg-amber-100 text-amber-700"
                          }`}
                        >
                          {e.submissionStatus}
                        </span>
                        <button
                          onClick={() => setEntryModal({ mode: "edit", data: e })}
                          className="grid h-9 w-9 place-items-center rounded-xl bg-mist text-royal hover:bg-royal hover:text-white"
                          aria-label="Edit entry"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={() => remove("entries", e.id)}
                          className="grid h-9 w-9 place-items-center rounded-xl bg-red-50 text-red-500 hover:bg-red-500 hover:text-white"
                          aria-label="Delete entry"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* SQUAD */}
            {tab === "squad" && (
              <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-extrabold text-midnight">House squad</h2>
                    <p className="text-[12.5px] font-semibold text-greytext">
                      Keep your member roster up to date. The committee sees these names.
                    </p>
                  </div>
                  <button
                    onClick={() => setMemberModal({ mode: "add", data: { name: "", role: "Member", note: "", positionOrder: members.length + 1 } })}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-midnight px-4 py-2.5 text-[13px] font-extrabold text-white"
                  >
                    <Users size={15} /> ADD MEMBER
                  </button>
                </div>

                {members.length === 0 ? (
                  <p className="mt-6 rounded-2xl bg-mist p-8 text-center text-sm font-bold text-greytext">
                    No squad members added yet.
                  </p>
                ) : (
                  <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                    {members.map((m) => (
                      <div key={m.id} className="flex items-center gap-3 rounded-2xl border border-slate-100 px-4 py-3">
                        <span
                          className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-xs font-extrabold text-white"
                          style={{ background: `linear-gradient(135deg, ${accent}, ${accent2})` }}
                        >
                          {m.name.charAt(0)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-extrabold text-midnight">{m.name}</p>
                          <p className="truncate text-xs font-semibold text-greytext">{m.role}</p>
                        </div>
                        <button
                          onClick={() => setMemberModal({ mode: "edit", data: m })}
                          className="grid h-8 w-8 place-items-center rounded-lg bg-mist text-royal hover:bg-royal hover:text-white"
                          aria-label="Edit member"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          onClick={() => remove("members", m.id)}
                          className="grid h-8 w-8 place-items-center rounded-lg bg-red-50 text-red-500 hover:bg-red-500 hover:text-white"
                          aria-label="Remove member"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* PROGRAMS */}
            {tab === "programs" && (
              <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white">
                <div className="border-b border-slate-100 px-6 py-4">
                  <h2 className="text-lg font-extrabold text-midnight">Festival programs</h2>
                  <p className="text-[12.5px] font-semibold text-greytext">
                    Read-only timetable published by the committee.
                  </p>
                </div>
                {programs.length === 0 ? (
                  <p className="px-6 py-8 text-center text-sm font-bold text-greytext">
                    No programs published yet.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {programs.map((p) => (
                      <div key={p.id} className="flex flex-wrap items-center gap-3 px-6 py-3.5">
                        <span className="inline-flex items-center gap-1.5 text-[12px] font-extrabold text-royal">
                          <Clock size={13} />
                          {p.startTime || "TBA"}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-extrabold text-midnight">{p.title}</p>
                          <p className="truncate text-xs font-semibold text-greytext">
                            {p.eventDate ?? "Date TBA"} · {p.venue || "Venue TBA"} · {p.eventType}
                          </p>
                        </div>
                        <span className="rounded-full bg-mist px-3 py-1 text-[10px] font-extrabold uppercase text-slate-600">
                          {p.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ENTRY MODAL */}
      {entryModal && (
        <div className="fixed inset-0 z-[75] flex items-end justify-center bg-midnight/65 p-0 backdrop-blur-sm sm:items-center sm:p-6" onClick={() => !saving && setEntryModal(null)}>
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-[28px] bg-white p-6 sm:rounded-[28px]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-midnight">
                {entryModal.mode === "add" ? "Add program candidate" : "Edit candidate"}
              </h3>
              <button onClick={() => setEntryModal(null)} className="grid h-9 w-9 place-items-center rounded-xl bg-mist text-slate-500" aria-label="Close">
                <X size={17} />
              </button>
            </div>
            <div className="mt-5 space-y-4">
              <div>
                <label className={labelCls}>CANDIDATE NAME</label>
                <input
                  className={inputCls}
                  value={entryModal.data.name ?? ""}
                  onChange={(e) => setEntryModal({ ...entryModal, data: { ...entryModal.data, name: e.target.value } })}
                  placeholder="Full name"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelCls}>CHEST NUMBER</label>
                  <input
                    className={inputCls}
                    value={entryModal.data.chestNumber ?? ""}
                    onChange={(e) => setEntryModal({ ...entryModal, data: { ...entryModal.data, chestNumber: e.target.value } })}
                    placeholder="e.g. A-101"
                  />
                </div>
                <div>
                  <label className={labelCls}>PROGRAM</label>
                  <select
                    className={inputCls}
                    value={entryModal.data.eventId ?? ""}
                    onChange={(e) => setEntryModal({ ...entryModal, data: { ...entryModal.data, eventId: e.target.value } })}
                  >
                    <option value="">— Select program —</option>
                    {programs.map((p) => (
                      <option key={p.id} value={p.id}>{p.title}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className={labelCls}>PROJECT LINK (OPTIONAL)</label>
                <input
                  className={inputCls}
                  value={entryModal.data.projectUrl ?? ""}
                  onChange={(e) => setEntryModal({ ...entryModal, data: { ...entryModal.data, projectUrl: e.target.value } })}
                  placeholder="https://…"
                />
              </div>
              <div>
                <label className={labelCls}>NOTE TO THE COMMITTEE</label>
                <textarea
                  rows={3}
                  className={`${inputCls} resize-none`}
                  value={entryModal.data.note ?? ""}
                  onChange={(e) => setEntryModal({ ...entryModal, data: { ...entryModal.data, note: e.target.value } })}
                />
              </div>
            </div>
            {error && <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600">{error}</p>}
            <div className="mt-6 flex gap-3">
              <button onClick={() => setEntryModal(null)} className="flex-1 rounded-2xl border border-slate-200 px-4 py-3.5 text-sm font-extrabold text-slate-600">
                CANCEL
              </button>
              <button
                onClick={saveEntry}
                disabled={saving}
                className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-royal to-electric px-4 py-3.5 text-sm font-extrabold tracking-widest text-white disabled:opacity-60"
              >
                {saving && <Loader2 size={15} className="animate-spin" />}
                {entryModal.mode === "add" ? "SEND TO ADMIN" : "SAVE"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MEMBER MODAL */}
      {memberModal && (
        <div className="fixed inset-0 z-[75] flex items-end justify-center bg-midnight/65 p-0 backdrop-blur-sm sm:items-center sm:p-6" onClick={() => !saving && setMemberModal(null)}>
          <div className="w-full max-w-md rounded-t-[28px] bg-white p-6 sm:rounded-[28px]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-midnight">
                {memberModal.mode === "add" ? "Add squad member" : "Edit squad member"}
              </h3>
              <button onClick={() => setMemberModal(null)} className="grid h-9 w-9 place-items-center rounded-xl bg-mist text-slate-500" aria-label="Close">
                <X size={17} />
              </button>
            </div>
            <div className="mt-5 space-y-4">
              <div>
                <label className={labelCls}>NAME</label>
                <input
                  className={inputCls}
                  value={memberModal.data.name ?? ""}
                  onChange={(e) => setMemberModal({ ...memberModal, data: { ...memberModal.data, name: e.target.value } })}
                />
              </div>
              <div>
                <label className={labelCls}>ROLE</label>
                <input
                  className={inputCls}
                  value={memberModal.data.role ?? ""}
                  onChange={(e) => setMemberModal({ ...memberModal, data: { ...memberModal.data, role: e.target.value } })}
                  placeholder="Member / Captain"
                />
              </div>
              <div>
                <label className={labelCls}>NOTE</label>
                <input
                  className={inputCls}
                  value={memberModal.data.note ?? ""}
                  onChange={(e) => setMemberModal({ ...memberModal, data: { ...memberModal.data, note: e.target.value } })}
                />
              </div>
            </div>
            {error && <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600">{error}</p>}
            <div className="mt-6 flex gap-3">
              <button onClick={() => setMemberModal(null)} className="flex-1 rounded-2xl border border-slate-200 px-4 py-3.5 text-sm font-extrabold text-slate-600">
                CANCEL
              </button>
              <button
                onClick={saveMember}
                disabled={saving}
                className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-royal to-electric px-4 py-3.5 text-sm font-extrabold tracking-widest text-white disabled:opacity-60"
              >
                {saving && <Loader2 size={15} className="animate-spin" />}
                SAVE
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
