export type Result = {
  status: 200 | 400 | 401;
  outcome: "agent" | "person" | "duplicate" | "rejected";
  owner: string;
  reason: string;
};

// Routine questions go to the agent. Anything about money or safety goes to a person.
const ROUTES = new Map<string, Pick<Result, "outcome" | "owner" | "reason">>([
  ["order-status", { outcome: "agent", owner: "Support agent", reason: "Routine question" }],
  ["booking", { outcome: "agent", owner: "Booking agent", reason: "Routine booking" }],
  ["refund", { outcome: "person", owner: "Store manager", reason: "Involves money" }],
  ["safety", { outcome: "person", owner: "Head mechanic", reason: "Involves safety" }],
]);

const bytes = (text: string) => new TextEncoder().encode(text);
const hmacKey = (secret: string) =>
  crypto.subtle.importKey("raw", bytes(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);

export async function sign(body: string, secret: string): Promise<string> {
  const mac = await crypto.subtle.sign("HMAC", await hmacKey(secret), bytes(body));
  return [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function signatureMatches(body: string, signature: string, secret: string): Promise<boolean> {
  if (!/^[0-9a-f]{64}$/.test(signature)) return false;
  const mac = Uint8Array.from(signature.match(/../g)!, (pair) => parseInt(pair, 16));
  return crypto.subtle.verify("HMAC", await hmacKey(secret), mac, bytes(body));
}

function readEvent(body: string): { id: string; category: string } | null {
  try {
    const event = JSON.parse(body);
    return typeof event?.id === "string" && typeof event.category === "string" ? event : null;
  } catch {
    return null;
  }
}

export function createRouter(secret: string) {
  // shortcut: seen ids live in memory, use a database unique key once there is a server
  const seen = new Set<string>();

  return async (body: string, signature: string): Promise<Result> => {
    if (!(await signatureMatches(body, signature, secret))) {
      return { status: 401, outcome: "rejected", owner: "Nobody", reason: "Signature does not match the body" };
    }
    const event = readEvent(body);
    if (!event) return { status: 400, outcome: "rejected", owner: "Nobody", reason: "Not a valid event" };
    if (seen.has(event.id)) {
      return { status: 200, outcome: "duplicate", owner: "Nobody", reason: "Already handled, so nothing runs twice" };
    }
    seen.add(event.id);
    const route = ROUTES.get(event.category);
    return { status: 200, ...(route ?? { outcome: "person", owner: "Triage desk", reason: "Unknown category" }) };
  };
}
