import { normalize } from "./check.js";

// Numbers travel in the URL fragment (#n=46081-20_00091-5), which is never sent to the server.
export function encodeShare(entries) {
  return "#n=" + entries.map((e) => `${e.number}-${e.stake}`).join("_");
}

export function decodeShare(hash) {
  if (!hash.startsWith("#n=")) return [];
  const entries = new Map();
  for (const part of hash.slice(3).split("_")) {
    const [number, stake] = part.split("-");
    const value = Number(stake);
    if (normalize(number) === number && value > 0 && Number.isFinite(value)) {
      entries.set(number, { number, stake: value });
    }
  }
  return [...entries.values()];
}
