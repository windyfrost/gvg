import { parseBattlefield } from "./battlefield-data.ts";
import type { BattlefieldProvider } from "./battlefield-provider.ts";

const limit=256*1024;

export class RemoteBattlefieldProvider implements BattlefieldProvider {
  private readonly url: URL;
  private readonly token: string;
  private readonly fetcher: typeof fetch;
  constructor(endpoint: string, token: string, fetcher = fetch) {
    this.token=token;
    this.fetcher=fetcher;
    this.url=new URL(endpoint);
    if (this.url.protocol !== "https:" || this.url.username || this.url.password || this.url.hash || !token.trim()) {
      throw new Error("Invalid battlefield provider configuration");
    }
  }

  async read(signal?: AbortSignal) {
    const timeout=AbortSignal.timeout(5000);
    const response=await this.fetcher(this.url,{
      headers:{Accept:"application/json",Authorization:`Bearer ${this.token}`},
      signal:signal?AbortSignal.any([signal,timeout]):timeout,
      cache:"no-store",redirect:"error",
    });
    if (!response.ok || !/^application\/json(?:\s*;|$)/i.test(response.headers.get("content-type")??"") ||
        !response.body || Number(response.headers.get("content-length"))>limit) {
      await response.body?.cancel();
      throw new Error("Invalid upstream map response");
    }
    const reader=response.body.getReader();
    try {
      let bytes=0, text="";
      const decoder=new TextDecoder("utf-8",{fatal:true});
      for (;;) {
        const part=await reader.read();
        if (part.done) break;
        bytes+=part.value.byteLength;
        if (bytes>limit) throw new Error("Map response exceeds size limit");
        text+=decoder.decode(part.value,{stream:true});
      }
      return parseBattlefield(JSON.parse(text+decoder.decode()));
    } finally {
      await reader.cancel().catch(()=>{});
      reader.releaseLock();
    }
  }
}
