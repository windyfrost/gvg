"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { INNER_WAYS, MYSTIC_SKILLS, MYSTIC_STAGES, SKILL_TIERS } from "../lib/player-skill-catalog";

type Result = { kind: "idle" | "sending" | "success" | "error"; message?: string; requestId?: string };

function optional(value: FormDataEntryValue | null) {
  const normalized = String(value ?? "").trim();
  return normalized || null;
}

type SkillKind = "inner_way" | "mystic_skill";

function selectedSkills(form: FormData, kind: SkillKind, slots: number) {
  return Array.from({ length: slots }, (_, index) => {
    const slot = index + 1;
    const skillName = optional(form.get(`${kind}_${slot}_name`));
    if (!skillName) return null;
    return {
      skill_name: skillName,
      tier: Number(form.get(`${kind}_${slot}_tier`)),
      stage: kind === "mystic_skill" ? Number(form.get(`${kind}_${slot}_stage`)) : null,
    };
  }).filter(item => item !== null);
}

function SkillSlots({ kind, slots }: { kind: SkillKind; slots: number }) {
  const isMystic = kind === "mystic_skill";
  const catalog = isMystic ? MYSTIC_SKILLS : INNER_WAYS;
  const label = isMystic ? "Mystic Skill" : "Inner Way";

  return <fieldset className="skill-fieldset wide">
    <legend>{label}s <small>{slots} loadout slots</small></legend>
    <div className="skill-list">
      {Array.from({ length: slots }, (_, index) => {
        const slot = index + 1;
        return <div className="skill-row" key={`${kind}-${slot}`}>
          <label>
            <span>{label} {slot}</span>
            <select name={`${kind}_${slot}_name`} defaultValue="">
              <option value="">Not selected</option>
              {catalog.map(skill => <option key={skill} value={skill}>{skill}</option>)}
            </select>
          </label>
          <label>
            <span>Tier attained</span>
            <select name={`${kind}_${slot}_tier`} defaultValue="1">
              {SKILL_TIERS.map(tier => <option key={tier} value={tier}>Tier {tier}</option>)}
            </select>
          </label>
          {isMystic ? <label>
            <span>Stage attained</span>
            <select name={`${kind}_${slot}_stage`} defaultValue="1">
              {MYSTIC_STAGES.map(stage => <option key={stage} value={stage}>Stage {stage}</option>)}
            </select>
          </label> : null}
        </div>;
      })}
    </div>
  </fieldset>;
}

export function PlayerRegistrationForm() {
  const [result, setResult] = useState<Result>({ kind: "idle" });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setResult({ kind: "sending" });
    const form = new FormData(formElement);
    const score = optional(form.get("equipment_score"));
    const payload = {
      game_account_id: form.get("game_account_id"),
      game_name: form.get("game_name"),
      discord_user_id: form.get("discord_user_id"),
      discord_username: form.get("discord_username"),
      build_name: form.get("build_name"),
      primary_weapon: form.get("primary_weapon"),
      primary_martial_art: form.get("primary_martial_art"),
      secondary_weapon: optional(form.get("secondary_weapon")),
      secondary_martial_art: optional(form.get("secondary_martial_art")),
      inner_ways: selectedSkills(form, "inner_way", 4),
      mystic_skills: selectedSkills(form, "mystic_skill", 8),
      gear_set: optional(form.get("gear_set")),
      equipment_score: score === null ? null : Number(score),
      primary_role: form.get("primary_role"),
      secondary_role: optional(form.get("secondary_role")),
      preferred_playstyle: optional(form.get("preferred_playstyle")),
      gvg_experience: optional(form.get("gvg_experience")),
      preferred_lane: optional(form.get("preferred_lane")),
      preferred_responsibility: optional(form.get("preferred_responsibility")),
      can_lead_squad: form.get("can_lead_squad") === "on",
      role_flexibility: optional(form.get("role_flexibility")),
      voice_available: form.get("voice_available") === "on",
      microphone_available: form.get("microphone_available") === "on",
    };

    try {
      const response = await fetch("/api/players/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Registration failed.");
      setResult({
        kind: "success",
        message: `Registration ${body.player_id} is pending officer approval.`,
        requestId: body.request_id,
      });
      formElement.reset();
    } catch (error) {
      setResult({ kind: "error", message: error instanceof Error ? error.message : "Registration failed." });
    }
  }

  const sending = result.kind === "sending";
  return <form className="registration-form" onSubmit={submit}>
    <section className="panel form-section">
      <div className="panel-heading"><span className="eyebrow">01 / IDENTITY</span><h2>Player identity</h2></div>
      <div className="form-grid">
        <label>In-game account ID<input name="game_account_id" required maxLength={100} autoComplete="off" /></label>
        <label>In-game name<input name="game_name" required maxLength={100} autoComplete="nickname" /></label>
        <label>Discord user ID<input name="discord_user_id" required pattern="[1-9][0-9]{0,19}" inputMode="numeric" maxLength={20} /></label>
        <label>Discord username<input name="discord_username" required maxLength={100} autoComplete="username" /></label>
      </div>
      <p className="form-note">This staging form records a pending application. Discord ownership still requires officer verification.</p>
    </section>

    <section className="panel form-section">
      <div className="panel-heading"><span className="eyebrow">02 / HEALER BUILD</span><h2>Combat loadout</h2></div>
      <div className="form-grid">
        <label>Build name<input name="build_name" required defaultValue="Healer" maxLength={100} /></label>
        <label>Primary role<select name="primary_role" defaultValue="Healer"><option>Healer</option><option>Support</option><option>Flex</option><option>Tank</option><option>Damage</option></select></label>
        <label>Primary weapon<input name="primary_weapon" required maxLength={100} /></label>
        <label>Primary martial art<input name="primary_martial_art" required maxLength={100} /></label>
        <label>Secondary weapon<input name="secondary_weapon" maxLength={100} /></label>
        <label>Secondary martial art<input name="secondary_martial_art" maxLength={100} /></label>
        <label>Gear set<input name="gear_set" maxLength={100} /></label>
        <label>Equipment score<input name="equipment_score" type="number" min="0" max="10000000" inputMode="numeric" /></label>
        <SkillSlots kind="inner_way" slots={4} />
        <SkillSlots kind="mystic_skill" slots={8} />
      </div>
    </section>

    <section className="panel form-section">
      <div className="panel-heading"><span className="eyebrow">03 / GVG PROFILE</span><h2>Preferences and availability</h2></div>
      <div className="form-grid">
        <label>Secondary role<select name="secondary_role" defaultValue=""><option value="">None</option><option>Healer</option><option>Support</option><option>Flex</option><option>Tank</option><option>Damage</option></select></label>
        <label>Preferred lane<input name="preferred_lane" maxLength={100} /></label>
        <label>Preferred playstyle<input name="preferred_playstyle" maxLength={100} placeholder="e.g. backline sustain" /></label>
        <label>GvG experience<input name="gvg_experience" maxLength={100} /></label>
        <label className="wide">Preferred responsibility<input name="preferred_responsibility" maxLength={100} placeholder="e.g. main group healing and cleanse calls" /></label>
        <label className="wide">Role flexibility<input name="role_flexibility" maxLength={100} /></label>
      </div>
      <fieldset className="check-grid"><legend>Availability</legend>
        <label><input name="voice_available" type="checkbox" defaultChecked /> Voice communication available</label>
        <label><input name="microphone_available" type="checkbox" defaultChecked /> Microphone available</label>
        <label><input name="can_lead_squad" type="checkbox" /> Can lead a squad</label>
      </fieldset>
    </section>

    <div className="form-actions">
      <button className="button primary-button" type="submit" disabled={sending}>{sending ? "Submitting…" : "Submit pending registration"}</button>
      <div className={`form-result ${result.kind}`} role="status" aria-live="polite">
        {result.message}{result.requestId ? <small>Request {result.requestId}</small> : null}
      </div>
    </div>
  </form>;
}
