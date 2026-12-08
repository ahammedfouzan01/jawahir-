import { NextResponse } from "next/server";
import { db } from "@/db";
import { teamAccounts, teams } from "@/db/schema";
import { asc, eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { getSession } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

/** Admin-only management of the per-house Team Console logins. */
async function requireAdmin() {
  return await getSession();
}

export async function GET() {
  if (!(await requireAdmin()))
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    await ensureSeeded();
    const rows = await db
      .select({
        id: teamAccounts.id,
        teamId: teamAccounts.teamId,
        username: teamAccounts.username,
        displayName: teamAccounts.displayName,
        isActive: teamAccounts.isActive,
        lastLoginAt: teamAccounts.lastLoginAt,
        createdAt: teamAccounts.createdAt,
        teamName: teams.name,
        teamSlug: teams.slug,
      })
      .from(teamAccounts)
      .leftJoin(teams, eq(teams.id, teamAccounts.teamId))
      .orderBy(asc(teams.name));

    const houses = await db.select().from(teams).orderBy(asc(teams.name));

    return NextResponse.json({
      accounts: rows,
      houses: houses.map((t) => ({ id: t.id, name: t.name, slug: t.slug })),
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to load" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  if (!(await requireAdmin()))
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const teamId = String(body.teamId ?? "");
    const username = String(body.username ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    const displayName = String(body.displayName ?? "").trim();
    const isActive = body.isActive === undefined ? true : Boolean(body.isActive);

    if (!teamId)
      return NextResponse.json({ error: "Choose a house." }, { status: 400 });
    if (!/^[a-z0-9._-]{3,32}$/.test(username))
      return NextResponse.json(
        {
          error:
            "Username must be 3–32 characters (letters, numbers, dot, dash or underscore).",
        },
        { status: 400 }
      );
    if (password.length < 6)
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );

    const house = await db.select().from(teams).where(eq(teams.id, teamId)).limit(1);
    if (house.length === 0)
      return NextResponse.json({ error: "House not found." }, { status: 404 });

    const existing = await db
      .select()
      .from(teamAccounts)
      .where(eq(teamAccounts.username, username))
      .limit(1);
    if (existing.length > 0)
      return NextResponse.json(
        { error: "That username is already taken." },
        { status: 409 }
      );

    const passwordHash = await bcrypt.hash(password, 10);
    const [created] = await db
      .insert(teamAccounts)
      .values({
        teamId,
        username,
        passwordHash,
        displayName: displayName || house[0].name,
        isActive,
      })
      .returning();

    return NextResponse.json(
      {
        account: {
          id: created.id,
          teamId: created.teamId,
          username: created.username,
          displayName: created.displayName,
          isActive: created.isActive,
        },
      },
      { status: 201 }
    );
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Could not create the login." },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  if (!(await requireAdmin()))
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const id = String(body.id ?? "");
    if (!id) return NextResponse.json({ error: "Missing id." }, { status: 400 });

    const update: Record<string, unknown> = {};
    if (body.teamId) update.teamId = String(body.teamId);
    if (typeof body.displayName === "string") update.displayName = body.displayName.trim();
    if (body.isActive !== undefined) update.isActive = Boolean(body.isActive);

    if (typeof body.username === "string" && body.username.trim()) {
      const username = body.username.trim().toLowerCase();
      if (!/^[a-z0-9._-]{3,32}$/.test(username))
        return NextResponse.json(
          { error: "Username must be 3–32 characters (letters, numbers, . _ -)." },
          { status: 400 }
        );
      const clash = await db
        .select()
        .from(teamAccounts)
        .where(eq(teamAccounts.username, username))
        .limit(1);
      if (clash.length > 0 && clash[0].id !== id)
        return NextResponse.json({ error: "That username is already taken." }, { status: 409 });
      update.username = username;
    }

    if (typeof body.password === "string" && body.password.length > 0) {
      if (body.password.length < 6)
        return NextResponse.json(
          { error: "Password must be at least 6 characters." },
          { status: 400 }
        );
      update.passwordHash = await bcrypt.hash(body.password, 10);
    }

    const rows = await db
      .update(teamAccounts)
      .set(update)
      .where(eq(teamAccounts.id, id))
      .returning();

    if (rows.length === 0)
      return NextResponse.json({ error: "Login not found." }, { status: 404 });

    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Could not update the login." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  if (!(await requireAdmin()))
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id." }, { status: 400 });
  try {
    await db.delete(teamAccounts).where(eq(teamAccounts.id, id));
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Delete failed." },
      { status: 500 }
    );
  }
}
