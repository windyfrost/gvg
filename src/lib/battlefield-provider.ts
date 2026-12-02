import raw from "../../public/assets/maps/battlefield.json";
import { parseBattlefield, type Battlefield } from "./battlefield-data";
import { RemoteBattlefieldProvider } from "./remote-battlefield";

export interface BattlefieldProvider {
  read(signal?: AbortSignal): Promise<Battlefield>;
}
export class LocalBattlefieldProvider implements BattlefieldProvider {
  async read(): Promise<Battlefield> {
    return parseBattlefield(raw);
  }
}
export const battlefieldProvider: BattlefieldProvider = {
  async read(signal) {
    const url=process.env.GVG_MAP_API_URL, token=process.env.GVG_MAP_API_TOKEN;
    if (!url && !token) return new LocalBattlefieldProvider().read();
    if (!url || !token) throw new Error("Incomplete battlefield provider configuration");
    return new RemoteBattlefieldProvider(url,token).read(signal);
  },
};
export function refreshSeconds() {
  const seconds=Number(process.env.GVG_BATTLEFIELD_REFRESH_SECONDS);
  return Number.isInteger(seconds) && seconds >= 5 && seconds <= 300 ? seconds : 30;
}
