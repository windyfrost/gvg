import "server-only";

export type RosterSkill = { name: string; tier: number; stage: number | null };

export type RosterPlayer = {
  game_name: string;
  registration_status: "pending" | "approved";
  build: {
    name: string;
    primary_weapon: string;
    primary_martial_art: string;
    secondary_weapon: string | null;
    secondary_martial_art: string | null;
  };
  profile: {
    preferred_playstyle: string | null;
    gvg_experience: string | null;
    preferred_lane: string | null;
    preferred_responsibility: string | null;
    can_lead_squad: boolean | null;
    role_flexibility: string | null;
    voice_available: boolean | null;
    microphone_available: boolean | null;
  };
  skills: { inner_ways: RosterSkill[]; mystic_skills: RosterSkill[] };
  weekly: {
    attendance: "Saturday" | "Sunday" | "Both" | null;
    days: Array<{
      day: "Saturday" | "Sunday";
      starts_at: string;
      war_status: "scheduled" | "live" | "completed" | "cancelled";
      registration_status: "pending" | "approved" | "declined" | "withdrawn" | null;
    }>;
  };
};

export type GuildRoster = {
  generated_at: string;
  week_start: string;
  rollover_at: string;
  players: RosterPlayer[];
};

function apiConfiguration() {
  const rawUrl = process.env.GVG_API_URL;
  const token = process.env.GVG_API_TOKEN;
  if (!rawUrl || !token) throw new Error("Guild roster service is not configured.");
  const url = new URL(rawUrl);
  if (url.protocol !== "https:") throw new Error("GVG_API_URL must use HTTPS.");
  return { url, token };
}

export async function getGuildRoster(): Promise<GuildRoster> {
  const configuration = apiConfiguration();
  const response = await fetch(new URL("/v1/players/roster", configuration.url), {
    headers: { authorization: `Bearer ${configuration.token}` },
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Guild roster service returned ${response.status}.`);
  return response.json() as Promise<GuildRoster>;
}
