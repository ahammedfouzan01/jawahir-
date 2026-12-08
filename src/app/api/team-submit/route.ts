import { NextResponse } from "next/server";
import { db } from "@/db";
import { events, participants } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

/**
 * Public Team Portal submission. Anyone entering a program publishes their
 * entry here and the organising committee receives it in the admin portal
 * (Team Assignment) with status "pending" for review.
 */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = String(body.name ?? "").trim();
    const eventId = String(body.eventId ?? "").trim();
    const chestNumber = String(body.chestNumber ?? "").trim();
    const teamId = body.teamId ? String(body.teamId) : null;
    const projectUrl = String(body.projectUrl ?? "").trim();
    const submittedBy = String(body.submittedBy ?? "").trim();
    const note = String(body.note ?? "").trim();

    if (name.length < 2)
      return NextResponse.json({ error: "Please enter your full name." }, { status: 400 });
    if (!eventId)
      return NextResponse.json({ error: "Please choose a program." }, { status: 400 });
    if (projectUrl && !/^https?:\/\/.+/i.test(projectUrl))
      return NextResponse.json(
        { error: "Project link must start with http:// or https://" },
        { status: 400 }
      );

    const program = await db
      .select()
      .from(events)
      .where(eq(events.id, eventId))
      .limit(1);
    if (program.length === 0)
      return NextResponse.json({ error: "That program no longer exists." }, { status: 400 });

    const [created] = await db
      .insert(participants)
      .values({
        eventId,
        name,
        chestNumber,
        teamId,
        projectUrl,
        submittedBy,
        note,
        submissionStatus: "pending",
        submittedAt: new Date(),
        // Team assignment is manual — never driven by the clock.
        excludeFromAutoCheck: true,
      })
      .returning();

    return NextResponse.json({ ok: true, submission: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Could not publish your entry. Please try again." },
      { status: 500 }
    );
  }
}
