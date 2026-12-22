export type Order = { id: number; status: "open" | "done"; due: string; mechanic: string | null };
export type Check = { name: string; count: number };
export type Night = { saved: boolean; note: string; stored: Order[]; checks: Check[] };

const MAX_DROP = 0.2;

export function runNight(stored: Order[], source: Order[], today: string): Night {
  const refuse = (note: string): Night => ({ saved: false, note, stored, checks: [] });
  if (source.length === 0) return refuse("Refused: source returned no orders");
  if (source.length < stored.length * (1 - MAX_DROP)) {
    return refuse(`Refused: orders fell from ${stored.length} to ${source.length}, more than ${MAX_DROP * 100}%`);
  }
  return { saved: true, note: `Saved ${source.length} orders`, stored: source, checks: runChecks(source, today) };
}

function runChecks(orders: Order[], today: string): Check[] {
  const open = orders.filter((o) => o.status === "open");
  return [
    { name: "Overdue repairs", count: open.filter((o) => o.due < today).length },
    { name: "Open with no mechanic", count: open.filter((o) => !o.mechanic).length },
    { name: "Duplicate order numbers", count: orders.length - new Set(orders.map((o) => o.id)).size },
  ];
}

/** Made-up orders, the same every time so the demo is repeatable. */
export function makeOrders(count: number): Order[] {
  const mechanics = ["Ana", "Ben", "Carlo"];
  return Array.from({ length: count }, (_, i) => ({
    id: 1001 + i,
    status: i % 4 === 0 ? "open" : "done",
    due: `2026-03-${String((i % 28) + 1).padStart(2, "0")}`,
    mechanic: i % 40 === 0 ? null : mechanics[i % 3],
  }));
}
