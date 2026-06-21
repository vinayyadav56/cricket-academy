import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** URL-safe slug from arbitrary text. */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** Append a short random suffix to keep slugs unique. */
export function uniqueSlug(input: string): string {
  return `${slugify(input)}-${Math.random().toString(36).slice(2, 7)}`;
}

// --- Money (stored as integer paise) ---
export function rupeesToPaise(rupees: number): number {
  return Math.round(rupees * 100);
}
export function paiseToRupees(paise: number): number {
  return paise / 100;
}
export function formatMoney(paise: number, currency = "INR"): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(paiseToRupees(paise));
}

// --- Period keys (used by rankings, awards, fee cycles) ---
export function monthKey(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
export function yearKey(d: Date = new Date()): string {
  return String(d.getFullYear());
}
export function prevMonthKey(d: Date = new Date()): string {
  const p = new Date(d.getFullYear(), d.getMonth() - 1, 1);
  return monthKey(p);
}
export function monthLabel(periodKey: string): string {
  const [y, m] = periodKey.split("-").map(Number);
  if (!y || !m) return periodKey;
  return new Date(y, m - 1, 1).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
}

// --- Dates ---
export function formatDate(d?: Date | string | null): string {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
export function formatDateTime(d?: Date | string | null): string {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
export function ageFrom(dob?: Date | string | null): number | null {
  if (!dob) return null;
  const d = typeof dob === "string" ? new Date(dob) : dob;
  const diff = Date.now() - d.getTime();
  return Math.floor(diff / (365.25 * 24 * 3600 * 1000));
}

// --- Cricket helpers ---
export function oversFromBalls(balls: number): string {
  return `${Math.floor(balls / 6)}.${balls % 6}`;
}
export function strikeRate(runs: number, balls: number): number {
  return balls > 0 ? Math.round((runs / balls) * 10000) / 100 : 0;
}
export function economy(runs: number, balls: number): number {
  return balls > 0 ? Math.round((runs / (balls / 6)) * 100) / 100 : 0;
}
export function battingAverage(runs: number, dismissals: number): number {
  return dismissals > 0 ? Math.round((runs / dismissals) * 100) / 100 : runs;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}
