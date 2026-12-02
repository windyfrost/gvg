import { BattlefieldConsole } from "../components/battlefield-console";
import { battlefieldProvider, refreshSeconds } from "../lib/battlefield-provider";

export const dynamic = "force-dynamic";
export default async function Page() {
  const initial = await battlefieldProvider.read().catch(()=>null);
  return <div className="command-content">
    <header className="page-heading">
      <div><p className="eyebrow">OPERATIONS / TACTICAL MAP</p><h1>Battlefield</h1>
      <p className="text-muted">Inspect terrain and objective positions on the guild warfare reference map.</p></div>
      <span className="phase-chip">PHASE 8A <span aria-hidden="true">·</span> READ-ONLY</span>
    </header>
    <BattlefieldConsole initial={initial} interval={refreshSeconds()}/>
  </div>;
}
