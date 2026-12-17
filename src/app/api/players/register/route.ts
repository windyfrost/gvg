import { NextResponse } from "next/server";

export const runtime = "nodejs";

const maxBodyBytes = 32 * 1024;

function apiConfiguration() {
  const rawUrl = process.env.GVG_API_URL;
  const token = process.env.GVG_API_TOKEN;
  if (!rawUrl || !token) return null;

  const url = new URL(rawUrl);
  if (url.protocol !== "https:") throw new Error("GVG_API_URL must use HTTPS");
  return { url, token };
}

export async function POST(request: Request) {
  const length = Number(request.headers.get("content-length") ?? "0");
  if (length > maxBodyBytes) {
    return NextResponse.json({ error: "Registration is too large." }, { status: 413 });
  }

  let configuration: ReturnType<typeof apiConfiguration>;
  try {
    configuration = apiConfiguration();
  } catch {
    return NextResponse.json({ error: "Registration service is misconfigured." }, { status: 503 });
  }
  if (!configuration) {
    return NextResponse.json({ error: "Registration service is not enabled." }, { status: 503 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid registration request." }, { status: 400 });
  }

  const requestId = crypto.randomUUID();
  try {
    const response = await fetch(new URL("/v1/players/register", configuration.url), {
      method: "POST",
      headers: {
        authorization: `Bearer ${configuration.token}`,
        "content-type": "application/json",
        "x-request-id": requestId,
      },
      body: JSON.stringify(payload),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });

    if (response.ok) {
      return NextResponse.json(await response.json(), { status: response.status });
    }
    if (response.status === 409) {
      return NextResponse.json({ error: "This game or Discord account is already registered.", request_id: requestId }, { status: 409 });
    }
    if (response.status === 422 || response.status === 400) {
      return NextResponse.json({ error: "Check the required fields and try again.", request_id: requestId }, { status: 422 });
    }
    return NextResponse.json({ error: "Registration service rejected the request.", request_id: requestId }, { status: 502 });
  } catch {
    return NextResponse.json({ error: "Registration service is temporarily unavailable.", request_id: requestId }, { status: 503 });
  }
}
