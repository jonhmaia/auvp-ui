import { z } from "zod";
import { HttpError, invalidate, requireWrite, withSession } from "@/lib/api-handler";
import { createTag } from "@/lib/mcp/tools";

const CreateTagSchema = z.object({
  name: z.string().trim().min(1, "Informe o nome da tag").max(40),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Cor inválida").default("#3b82f6"),
});

export const POST = withSession(async (req, s) => {
  requireWrite(s);
  const body = await req.json().catch(() => null);
  const parsed = CreateTagSchema.safeParse(body);
  if (!parsed.success) throw new HttpError(400, parsed.error.issues[0]?.message ?? "Dados inválidos");
  const data = await createTag(s.apiKey, parsed.data.name, parsed.data.color);
  invalidate(`${s.userId}:`);
  return { ok: true, data };
});
