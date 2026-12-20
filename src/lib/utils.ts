import clsx, { type ClassValue } from "clsx";

export const cn = (...inputs: ClassValue[]) => clsx(inputs);

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const usdCompact = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 });

export const formatMoney = (n: number) => usd.format(n);
export const formatMoneyCompact = (n: number) => usdCompact.format(n);
export const formatNumber = (n: number) => n.toLocaleString("en-US");

export const uid = () => Math.random().toString(36).slice(2, 10);

/** Percentage change, or null when there is no baseline. */
export const delta = (current: number, previous: number) => (previous === 0 ? null : ((current - previous) / previous) * 100);
