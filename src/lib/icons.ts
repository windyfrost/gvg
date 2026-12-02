import manifest from "../../public/assets/icons/icon-manifest.json";
import { layers, webAssetUrl, type Objective } from "./battlefield-data";

export function iconUrl(key: keyof typeof manifest) {
  return webAssetUrl(manifest[key]);
}

export function objectiveIcon(objective: Objective) {
  const keys = layers.find(layer => layer.key === objective.type)!.icons;
  return iconUrl((objective.faction === "RED" ? keys[1] : keys[0]) ?? keys[0]);
}
