import { createHash, createHmac } from "node:crypto";

function trackingSecret() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error("SESSION_SECRET doit contenir au moins 32 octets.");
  }
  return secret;
}

export function createTrackingToken(idempotencyKey: string) {
  return createHmac("sha256", trackingSecret())
    .update(`order:${idempotencyKey}`)
    .digest("base64url");
}

export function hashTrackingToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
