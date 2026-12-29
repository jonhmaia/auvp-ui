import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { z } from "zod";
import { errorResponse, HttpError, invalidate } from "@/lib/api-handler";
import { detectCapabilities } from "@/lib/capabilities";
import { mapUser } from "@/lib/domain/mappers";
import { getProfile } from "@/lib/mcp/tools";
import { getSession } from "@/lib/session";

const ConnectSchema = z.object({
  apiKey: z.string().trim().min(10, "Cole uma API key válida da AUVP."),
});

export async function GET() {
  try {
    const s = await getSession();
    if (!s.apiKey || !s.userId) {
      return NextResponse.json({ authenticated: false }, { headers: { "Cache-Control": "private, no-store" } });
    }
    return NextResponse.json(
      {
        authenticated: true,
        user: { id: s.userId, name: s.name ?? "", email: s.email ?? null },
        capabilities: s.capabilities ?? { write: false, tools: [], checkedAt: "" },
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (e) {
    unstable_rethrow(e);
    return errorResponse(e);
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = ConnectSchema.safeParse(body);
    if (!parsed.success) {
      throw new HttpError(400, parsed.error.issues[0]?.message ?? "API key inválida.", "invalid_input");
    }
    const { apiKey } = parsed.data;
    // Validate key first via profile, then inspect capabilities.
    const profile = await getProfile(apiKey);
    const capabilities = await detectCapabilities(apiKey);
    const user = mapUser(profile);

    const session = await getSession();
    session.apiKey = apiKey;
    session.userId = user.id;
    session.name = user.name;
    session.email = user.email ?? undefined;
    session.capabilities = capabilities;
    await session.save();
    invalidate(`${user.id}:`);

    return NextResponse.json(
      { authenticated: true, user, capabilities },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (e) {
    unstable_rethrow(e);
    return errorResponse(e);
  }
}

export async function DELETE() {
  try {
    const s = await getSession();
    if (s.userId) invalidate(`${s.userId}:`);
    s.destroy();
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (e) {
    unstable_rethrow(e);
    return errorResponse(e);
  }
}
