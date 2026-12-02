export const layers = [
  { key: "human_wall", label: "Human Wall", caption: "Defensive towers", icons: ["human_wall_blue", "human_wall_red"] },
  { key: "goose", label: "Goose", caption: "Base objectives", icons: ["goose_blue", "goose_red"] },
  { key: "tree", label: "Tree", caption: "Carry objectives", icons: ["tree_blue", "tree_red"] },
  { key: "apparent_jungle_camp", label: "Jungle", caption: "Apparent camps", icons: ["jungle_neutral"] },
  { key: "neutral_boss_spawn_location", label: "Boss", caption: "Neutral spawn positions", icons: ["boss_neutral"] },
] as const;

export type Layer = typeof layers[number]["key"];
export type Faction = "BLUE" | "RED" | "NEUTRAL";
export type Point = { x: number; y: number };
export type Objective = {
  id: string; type: Layer; faction: Faction; point: Point;
  verification: "confirmed" | "provisional" | "unverified";
  reportedStatus: string;
};
export type Battlefield = { version: string; image: string; objectives: Objective[] };
export const mapImage = "/assets/maps/battlefield.png";
export const mapSize = { width: 1122, height: 1402 } as const;
const iconKeys = new Set<string>(layers.flatMap(layer => [...layer.icons]));
const assetPrefix = /^\/?(?:workspace\/|public\/)?assets\//;
export function webAssetUrl(value: unknown): string {
  if (typeof value !== "string" || !assetPrefix.test(value)) throw new Error("Invalid asset prefix");
  const path = value.replace(assetPrefix, "");
  if (path === "maps/battlefield.png") return mapImage;
  const icon = /^icons\/([a-z_]+)\.png$/.exec(path);
  if (!icon || !iconKeys.has(icon[1])) throw new Error("Unknown battlefield asset");
  return "/assets/" + path;
}

function row(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Expected an object");
  return value as Record<string, unknown>;
}
function label(value: unknown, pattern: RegExp) {
  if (typeof value !== "string" || !pattern.test(value)) throw new Error("Invalid battlefield label");
  return value;
}
function axis(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 1000) throw new Error("Invalid normalized position");
  return value;
}
const isPair = (v: unknown) => Array.isArray(v) && v.length === 2 && v[0] === 0 && v[1] === 1000;
const layerFor = (type: unknown) => layers.find(layer => layer.key === type);
function validateFaction(layer: Layer, faction: unknown): Faction {
  if (layer === "apparent_jungle_camp" || layer === "neutral_boss_spawn_location") {
    if (faction === "NEUTRAL") return faction;
  } else if (faction === "BLUE" || faction === "RED") return faction;
  throw new Error("Unexpected faction");
}

export function parseBattlefield(value: unknown): Battlefield {
  const data = row(value), cs = row(data.coordinate_system), range = row(cs.range), origin = row(cs.origin);
  if (cs.type !== "normalized_image_coordinates" || !isPair(range.x) || !isPair(range.y) ||
      origin.location !== "top-left" || origin.x !== 0 || origin.y !== 0 ||
      cs.x_direction !== "right" || cs.y_direction !== "down") throw new Error("Unsupported coordinate system");
  const image = webAssetUrl(data.image_path);
  if (image !== mapImage) throw new Error("Unexpected map image");
  if (!Array.isArray(data.objectives) || data.objectives.length > 100) throw new Error("Invalid objectives");
  const ids = new Set<string>();
  const objectives: Objective[] = data.objectives.map((value: unknown) => {
    const o = row(value), point = row(o.coordinates), layer = layerFor(o.objective_type);
    if (!layer) throw new Error("Unknown objective type");
    const id = label(o.id, /^[A-Za-z0-9_-]{1,80}$/);
    if (ids.has(id)) throw new Error("Duplicate objective ID");
    ids.add(id);
    const reportedStatus = o.verification_status == null ? "not_reported" : label(o.verification_status, /^[a-z_]{1,40}$/);
    const verification = reportedStatus === "confirmed" || reportedStatus === "commander_verified" ? "confirmed"
      : reportedStatus.startsWith("provisional") ? "provisional" : "unverified";
    return {id, type: layer.key, faction: validateFaction(layer.key, o.faction),
      point: {x: axis(point.x), y: axis(point.y)}, verification, reportedStatus};
  });
  return {version: label(data.map_version, /^[A-Za-z0-9][A-Za-z0-9 ._-]{0,79}$/), image, objectives};
}

export function toWireFormat(data: Battlefield) {
  return {map_version: data.version, image_path: data.image, coordinate_system: {
    type: "normalized_image_coordinates", range: {x:[0,1000], y:[0,1000]}, origin:{x:0,y:0,location:"top-left"}, x_direction:"right", y_direction:"down",
  }, objectives: data.objectives.map(o => ({
    id:o.id, objective_type:o.type, faction:o.faction, coordinates:o.point, verification_status:o.reportedStatus,
  }))};
}
