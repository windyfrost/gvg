import { battlefieldProvider } from "../../../lib/battlefield-provider";
import { toWireFormat } from "../../../lib/battlefield-data";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };

export async function GET(request: Request) {
  try {
    return Response.json(toWireFormat(await battlefieldProvider.read(request.signal)), {headers});
  } catch {
    return Response.json({error:"Battlefield data is unavailable."}, {status:503, headers});
  }
}
