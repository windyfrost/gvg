import { PlayerRegistrationForm } from "../../components/player-registration-form";

export const metadata = { title: "Guild Registration" };

export default function GuildRoster() {
  return <div className="command-content registration-page">
    <header className="page-heading">
      <div>
        <p className="eyebrow">OPERATIONS / GUILD ROSTER</p>
        <h1>Player registration</h1>
        <p className="text-muted">Submit your combat profile for officer review and future GvG assignments.</p>
      </div>
      <span className="phase-chip">STAGING <span aria-hidden="true">·</span> PENDING REVIEW</span>
    </header>
    <PlayerRegistrationForm />
  </div>;
}
