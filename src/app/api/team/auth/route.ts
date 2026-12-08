import { NextResponse } from "next/server";
import { db } from "@/db";
import { teamAccounts, teams } from "@/db/schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import {
  createTeamToken,
  getTeamSession,
  setTeamCookie,
  clearTeamCookie,
} from "@/lib/teamAuth";
import { ensureSeeded, ensureTeamAccounts, teamPasswordFor } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getTeamSession();
  if (!session) return NextResponse.json({ team: null }, { status: 401 });
  return NextResponse.json({ team: session });
}

export async function POST(req: Request) {
  await ensureSeeded();
  await ensureTeamAccounts();
  try {
    const body = await req.json();
    const username = String(body.username ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");

    if (!username || !password) {
      return NextResponse.json(
        { error: "Team username and password are required." },
        { status: 400 }
      );
    }

    // The house name itself is also accepted as the username.
    let rows = await db
      .select()
      .from(teamAccounts)
      .where(eq(teamAccounts.username, username))
      .limit(1);
    let account = rows[0];

    if (!account) {
      const allAccounts = await db.select().from(teamAccounts);
      const allTeams = await db.select().from(teams);
      const match = allAccounts.find((a) => {
        const team = allTeams.find((t) => t.id === a.teamId);
        return (
          team &&
          team.name.trim().toLowerCase() === username &&
          a.isActive
        );
      });
      if (match) account = match;
    }

    if (!account || !account.isActive) {
      return NextResponse.json(
        { error: "Invalid team username, or the account is disabled." },
        { status: 401 }
      );
    }

    const teamRows = await db
      .select()
      .from(teams)
      .where(eq(teams.id, account.teamId))
      .limit(1);
    const team = teamRows[0];
    if (!team) {
      return NextResponse.json({ error: "Team not found." }, { status: 401 });
    }

    // Accept the stored password, plus the published default
    // "<HOUSE NAME>123" (e.g. ALPHA / ALPHA123) in any letter case.
    const hashedOk = await bcrypt.compare(password, account.passwordHash);
    const defaultPassword = await teamPasswordFor(team.name);
    const defaultOk =
      password.trim().toUpperCase() === defaultPassword.toUpperCase();
    if (!hashedOk && !defaultOk) {
      return NextResponse.json({ error: "Incorrect password." }, { status: 401 });
    }

    const session = {
      accountId: account.id,
      username: account.username,
      teamId: team.id,
      teamName: team.name,
      teamSlug: team.slug,
      displayName: account.displayName || team.name,
    };

    await setTeamCookie(await createTeamToken(session));
    await db
      .update(teamAccounts)
      .set({ lastLoginAt: new Date() })
      .where(eq(teamAccounts.id, account.id));

    return NextResponse.json({ team: session });
  } catch {
    return NextResponse.json({ error: "Login failed. Try again." }, { status: 500 });
  }
}

export async function DELETE() {
  await clearTeamCookie();
  return NextResponse.json({ ok: true });
}
