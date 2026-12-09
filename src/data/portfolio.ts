/** Invented example so the table works without typing anything. Total: US$ 248,630. */
export const PORTFOLIO_ASSETS = [
  { symbol: "VOO", name: "Acciones de EE. UU.", current: 128000, target: 45 },
  { symbol: "VXUS", name: "Acciones fuera de EE. UU.", current: 38000, target: 20 },
  { symbol: "BND", name: "Bonos", current: 40630, target: 20 },
  { symbol: "GLD", name: "Oro", current: 16000, target: 5 },
  { symbol: "CASH", name: "Efectivo", current: 26000, target: 10 },
] as const;
