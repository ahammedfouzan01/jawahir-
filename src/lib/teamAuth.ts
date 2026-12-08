import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const TEAM_COOKIE = "aura_team_token";

export type TeamSession = {
  accountId: string;
  username: string;
  teamId: string;
  teamName: string;
  teamSlug: string;
  displayName: string;
};

function getSecret(): Uint8Array {
  const secret =
    process.env.ADMIN_JWT_SECRET || "aura-widad-friends-dev-secret-change-me";
  return new TextEncoder().encode(secret);
}

export async function createTeamToken(session: TeamSession): Promise<string> {
  return await new SignJWT({ ...session, role: "team" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecret());
}

export async function verifyTeamToken(token: string): Promise<TeamSession | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    if (payload.role !== "team") return null;
    return {
      accountId: String(payload.accountId),
      username: String(payload.username),
      teamId: String(payload.teamId),
      teamName: String(payload.teamName ?? ""),
      teamSlug: String(payload.teamSlug ?? ""),
      displayName: String(payload.displayName ?? payload.teamName ?? ""),
    };
  } catch {
    return null;
  }
}

export async function getTeamSession(): Promise<TeamSession | null> {
  const store = await cookies();
  const token = store.get(TEAM_COOKIE)?.value;
  if (!token) return null;
  return verifyTeamToken(token);
}

export async function setTeamCookie(token: string) {
  const store = await cookies();
  store.set(TEAM_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearTeamCookie() {
  const store = await cookies();
  store.delete(TEAM_COOKIE);
}

export { TEAM_COOKIE };
