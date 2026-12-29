import "server-only";
import { cookies } from "next/headers";
import { getIronSession, type SessionOptions } from "iron-session";

export type Capabilities = { write: boolean; tools: string[]; checkedAt: string };

export type SessionData = {
  apiKey?: string;
  userId?: number;
  name?: string;
  email?: string;
  capabilities?: Capabilities;
};

export const SESSION_COOKIE = "auvp_session";

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 32) return s;
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET (>= 32 caracteres) precisa estar configurado em produção.");
  }
  // Dev-only fallback so `npm run dev` works out of the box.
  return "dev-only-insecure-secret-change-me-please-0123456789";
}

export const sessionOptions = (): SessionOptions => ({
  password: secret(),
  cookieName: SESSION_COOKIE,
  ttl: 60 * 60 * 24 * 30, // 30 days
  cookieOptions: {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  },
});

export async function getSession() {
  return getIronSession<SessionData>(await cookies(), sessionOptions());
}
