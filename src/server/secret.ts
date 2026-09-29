import { isEmbeddedDb } from "./db";

/** Secret for JWTs and ticket QR signatures. Required in production with a real database. */
export function appSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === "production" && !isEmbeddedDb()) {
    throw new Error("AUTH_SECRET must be set in production");
  }
  return "shiliuzi-demo-secret-do-not-use-in-production";
}
