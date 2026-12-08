import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  events,
  participants,
  results,
  teamMembers,
  teamPointLogs,
  teams,
} from "@/db/schema";
import { asc, desc, eq, and } from "drizzle-orm";
import { getTeamSession } from "@/lib/teamAuth";

export const dynamic = "force-dynamic";

/** Every read is scoped to the signed-in team; writes force teamId. */
async function requireTeam() {
  const session = await getTeamSession();
  return session;
}

export async function GET(req: Request) {
  const session = await requireTeam();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const resource = searchParams.get("resource") ?? "";

  try {
    switch (resource) {
      case "session": {
        const [team] = await db
          .select()
          .from(teams)
          .where(eq(teams.id, session.teamId))
          .limit(1);
        const myResults = await db
          .select()
          .from(results)
          .where(and(eq(results.teamId, session.teamId), eq(results.isPublished, true)));
        const logs = await db
          .select()
          .from(teamPointLogs)
          .where(and(eq(teamPointLogs.teamId, session.teamId), eq(teamPointLogs.isPublished, true)));
        const programRows = await db.select().from(events);
        const programById = new Map(programRows.map((e) => [e.id, e]));
        const programPoints = myResults.reduce((s, r) => s + (r.points ?? 0), 0);
        const bonusPoints = logs.reduce((s, l) => s + (l.points ?? 0), 0);

        return NextResponse.json({
          team: {
            session,
            profile: team ?? null,
            points: programPoints + bonusPoints,
            programWins: myResults.length,
            first: myResults.filter((r) => r.position === 1).length,
            second: myResults.filter((r) => r.position === 2).length,
            third: myResults.filter((r) => r.position === 3).length,
          },
          results: myResults.map((r) => ({
            id: r.id,
            position: r.position,
            participantName: r.participantName,
            chestNumber: r.chestNumber,
            score: r.score,
            grade: r.grade,
            points: r.points,
            program: programById.get(r.eventId)?.title ?? "Program",
          })),
          bonusPoints: logs.map((l) => ({
            id: l.id,
            title: l.title,
            points: l.points,
            note: l.note,
          })),
        });
      }
      case "entries": {
        const rows = await db
          .select()
          .from(participants)
          .where(eq(participants.teamId, session.teamId))
          .orderBy(desc(participants.createdAt));
        const programRows = await db.select().from(events);
        const byId = new Map(programRows.map((e) => [e.id, e]));
        return NextResponse.json({
          data: rows.map((r) => ({
            ...r,
            programTitle: byId.get(r.eventId)?.title ?? "Program",
          })),
        });
      }
      case "members": {
        return NextResponse.json({
          data: await db
            .select()
            .from(teamMembers)
            .where(eq(teamMembers.teamId, session.teamId))
            .orderBy(asc(teamMembers.positionOrder)),
        });
      }
      case "programs": {
        const rows = await db
          .select()
          .from(events)
          .orderBy(asc(events.eventDate), asc(events.title));
        return NextResponse.json({
          data: rows.map((e) => ({
            id: e.id,
            title: e.title,
            eventDate: e.eventDate,
            startTime: e.startTime,
            endTime: e.endTime,
            venue: e.venue,
            status: e.status,
            eventType: e.eventType,
            participatingTeams: e.participatingTeams,
          })),
        });
      }
      default:
        return NextResponse.json({ error: "Unknown resource" }, { status: 400 });
    }
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to load" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const session = await requireTeam();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const resource = searchParams.get("resource") ?? "";
  const body = await req.json();

  try {
    if (resource === "entries") {
      const name = String(body.name ?? "").trim();
      const eventId = String(body.eventId ?? "").trim();
      if (name.length < 2)
        return NextResponse.json({ error: "Enter the candidate name." }, { status: 400 });
      if (!eventId)
        return NextResponse.json({ error: "Choose a program." }, { status: 400 });

      const projectUrl = String(body.projectUrl ?? "").trim();
      if (projectUrl && !/^https?:\/\/.+/i.test(projectUrl))
        return NextResponse.json(
          { error: "Project link must start with http:// or https://" },
          { status: 400 }
        );

      const [created] = await db
        .insert(participants)
        .values({
          eventId,
          name,
          chestNumber: String(body.chestNumber ?? "").trim(),
          teamId: session.teamId, // never trusted from the client
          projectUrl,
          submittedBy: session.username,
          note: String(body.note ?? "").trim(),
          submissionStatus: "pending",
          submittedAt: new Date(),
          excludeFromAutoCheck: true,
        })
        .returning();

      return NextResponse.json({ data: created }, { status: 201 });
    }

    if (resource === "members") {
      const name = String(body.name ?? "").trim();
      if (name.length < 2)
        return NextResponse.json({ error: "Enter the member name." }, { status: 400 });
      const [created] = await db
        .insert(teamMembers)
        .values({
          teamId: session.teamId,
          name,
          role: String(body.role ?? "Member").trim() || "Member",
          note: String(body.note ?? "").trim(),
          positionOrder: Number(body.positionOrder ?? 0),
          isPlaceholder: false,
        })
        .returning();
      return NextResponse.json({ data: created }, { status: 201 });
    }

    return NextResponse.json({ error: "Unknown resource" }, { status: 400 });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Create failed" },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  const session = await requireTeam();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const resource = searchParams.get("resource") ?? "";
  const id = searchParams.get("id") ?? "";
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
  const body = await req.json();

  try {
    if (resource === "entries") {
      const update: Record<string, unknown> = {};
      if (typeof body.name === "string") update.name = body.name.trim();
      if (typeof body.chestNumber === "string") update.chestNumber = body.chestNumber.trim();
      if (typeof body.note === "string") update.note = body.note.trim();
      if (typeof body.projectUrl === "string") {
        const url = body.projectUrl.trim();
        if (url && !/^https?:\/\/.+/i.test(url))
          return NextResponse.json(
            { error: "Project link must start with http:// or https://" },
            { status: 400 }
          );
        update.projectUrl = url;
      }
      if (typeof body.eventId === "string" && body.eventId) update.eventId = body.eventId;

      const rows = await db
        .update(participants)
        .set(update)
        .where(and(eq(participants.id, id), eq(participants.teamId, session.teamId)))
        .returning();
      if (rows.length === 0)
        return NextResponse.json({ error: "Entry not found for your team." }, { status: 404 });
      return NextResponse.json({ data: rows[0] });
    }

    if (resource === "members") {
      const update: Record<string, unknown> = {};
      if (typeof body.name === "string") update.name = body.name.trim();
      if (typeof body.role === "string") update.role = body.role.trim();
      if (typeof body.note === "string") update.note = body.note.trim();
      if (body.positionOrder !== undefined) update.positionOrder = Number(body.positionOrder);

      const rows = await db
        .update(teamMembers)
        .set(update)
        .where(and(eq(teamMembers.id, id), eq(teamMembers.teamId, session.teamId)))
        .returning();
      if (rows.length === 0)
        return NextResponse.json({ error: "Member not found for your team." }, { status: 404 });
      return NextResponse.json({ data: rows[0] });
    }

    return NextResponse.json({ error: "Unknown resource" }, { status: 400 });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Update failed" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const session = await requireTeam();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const resource = searchParams.get("resource") ?? "";
  const id = searchParams.get("id") ?? "";
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  try {
    if (resource === "entries") {
      await db
        .delete(participants)
        .where(and(eq(participants.id, id), eq(participants.teamId, session.teamId)));
      return NextResponse.json({ ok: true });
    }
    if (resource === "members") {
      await db
        .delete(teamMembers)
        .where(and(eq(teamMembers.id, id), eq(teamMembers.teamId, session.teamId)));
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: "Unknown resource" }, { status: 400 });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Delete failed" },
      { status: 500 }
    );
  }
}
