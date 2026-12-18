import type { GuildRoster, RosterPlayer, RosterSkill } from "../../lib/guild-roster";
import { getGuildRoster } from "../../lib/guild-roster";

export const metadata = { title: "Guild Roster" };
export const dynamic = "force-dynamic";

const dateTime = new Intl.DateTimeFormat("en-SG", {
  timeZone: "Asia/Singapore",
  weekday: "short",
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const refreshedTime = new Intl.DateTimeFormat("en-SG", {
  timeZone: "Asia/Singapore",
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

function SkillList({ title, skills }: { title: string; skills: RosterSkill[] }) {
  return <section className="inspection-content inspector">
    <div className="inspection-title">
      <h3>{title}</h3>
      <span className="status confirmed">{skills.length} recorded</span>
    </div>
    {skills.length ? <dl>
      {skills.map(skill => <div key={skill.name}>
        <dt>{skill.name}</dt>
        <dd className="coord">Tier {skill.tier}{skill.stage === null ? "" : ` · Stage ${skill.stage}`}</dd>
      </div>)}
    </dl> : <p className="text-muted">Not recorded</p>}
  </section>;
}

function Fact({ label, value }: { label: string; value: string | number | null }) {
  return value === null || value === "" ? null : <div><dt>{label}</dt><dd>{value}</dd></div>;
}

function PlayerCard({ player }: { player: RosterPlayer }) {
  const secondaryWeapon = player.build.secondary_weapon
    ? `${player.build.secondary_weapon}${player.build.secondary_martial_art ? ` · ${player.build.secondary_martial_art}` : ""}`
    : null;

  return <article className="panel">
    <header className="panel-heading map-heading">
      <div>
        <p className="eyebrow">COMBAT BUILD / {player.build.name.toUpperCase()}</p>
        <h2>{player.game_name}</h2>
      </div>
      <div className="map-status-key">
        <span className={`status ${player.registration_status === "approved" ? "confirmed" : ""}`}>{player.registration_status}</span>
        <span className={`status ${player.weekly.attendance ? "confirmed" : "unverified"}`}>
          {player.weekly.attendance ? `${player.weekly.attendance} roster` : "Not attending"}
        </span>
      </div>
    </header>

    <div className="inspection-content inspector">
      <div className="inspection-title"><h3>Weekly attendance</h3></div>
      <dl>
        {player.weekly.days.map(day => <div key={day.day}>
          <dt>{day.day}</dt>
          <dd>{dateTime.format(new Date(day.starts_at))} · {day.registration_status ?? "Not registered"}</dd>
        </div>)}
      </dl>
    </div>

    <div className="inspection-content inspector">
      <div className="inspection-title"><h3>Combat profile</h3></div>
      <dl>
        <Fact label="Primary weapon" value={`${player.build.primary_weapon} · ${player.build.primary_martial_art}`} />
        <Fact label="Secondary weapon" value={secondaryWeapon} />
        <Fact label="Preferred lane" value={player.profile.preferred_lane} />
        <Fact label="Responsibility" value={player.profile.preferred_responsibility} />
        <Fact label="Playstyle" value={player.profile.preferred_playstyle} />
        <Fact label="GvG experience" value={player.profile.gvg_experience} />
        <Fact label="Role flexibility" value={player.profile.role_flexibility} />
        <Fact label="Voice communication" value={player.profile.voice_available ? "Available" : "Not recorded"} />
        <Fact label="Microphone" value={player.profile.microphone_available ? "Available" : "Not recorded"} />
        <Fact label="Squad leadership" value={player.profile.can_lead_squad ? "Available" : "Not recorded"} />
      </dl>
    </div>

    <SkillList title="Inner Ways" skills={player.skills.inner_ways} />
    <SkillList title="Mystic Skills" skills={player.skills.mystic_skills} />
  </article>;
}

function RosterView({ roster }: { roster: GuildRoster }) {
  const attending = roster.players.filter(player => player.weekly.attendance !== null).length;
  const approved = roster.players.filter(player => player.registration_status === "approved").length;
  return <>
    <div className="data-strip">
      <span><i className="indicator" /> LIVE DATABASE</span>
      <span>Players <b>{roster.players.length}</b></span>
      <span>Attending this week <b>{attending}</b></span>
      <span>Approved profiles <b>{approved}</b></span>
      <span>Updated {refreshedTime.format(new Date(roster.generated_at))} GMT+8</span>
    </div>
    {roster.players.length ? <div className="secondary">
      {roster.players.map(player => <PlayerCard player={player} key={player.game_name} />)}
    </div> : <section className="panel placeholder">
      <span className="placeholder-glyph" aria-hidden="true">♙</span>
      <h2>No active player profiles</h2>
      <p className="text-muted">Verified registrations will appear here after they reach PostgreSQL.</p>
    </section>}
  </>;
}

export default async function GuildRosterPage() {
  let roster: GuildRoster | null = null;
  try {
    roster = await getGuildRoster();
  } catch {
    // Keep the page usable without exposing backend details or credentials.
  }

  return <div className="command-content">
    <header className="page-heading">
      <div>
        <p className="eyebrow">OPERATIONS / GUILD ROSTER</p>
        <h1>Weekly force roster</h1>
        <p className="text-muted">Combat profiles and confirmed weekend availability from the guild database.</p>
      </div>
      <span className="phase-chip">GMT+8 <span aria-hidden="true">·</span> SAT / SUN</span>
    </header>
    {roster ? <RosterView roster={roster} /> : <section className="panel placeholder">
      <span className="placeholder-glyph" aria-hidden="true">!</span>
      <h2>Roster temporarily unavailable</h2>
      <p className="text-muted">The command centre could not retrieve the safe roster view. No private account identifiers were exposed.</p>
    </section>}
    <aside className="panel layer-note">
      <b>Privacy boundary</b>
      <span>Discord IDs, in-game account IDs, internal database IDs and request identifiers are never included in this roster response.</span>
    </aside>
  </div>;
}
