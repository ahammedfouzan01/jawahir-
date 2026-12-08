import type { Metadata } from "next";
import TeamConsole from "@/components/TeamConsole";

export const metadata: Metadata = {
  title: "Team Console",
  description:
    "Secure house console for ALPHA and BETA team leaders — publish program entries, project links and manage your squad.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default function TeamConsolePage() {
  return (
    <main>
      <TeamConsole />
    </main>
  );
}
