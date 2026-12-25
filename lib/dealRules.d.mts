export type DealGroup = "food" | "restaurant" | "supermarket" | "electronics" | "ride-hailing" | "car-sharing" | "event";

export interface WeeklyDeal {
  id: string;
  group: DealGroup;
  merchant: string;
  title: string;
  summary: string;
  url: string;
  sourceName: string;
  sourceUrl: string;
  checkedOn: string;
  postedAt: string;
  validFrom?: string | null;
  validUntil?: string | null;
  ongoing?: boolean;
  price?: number | null;
  usualPrice?: number | null;
  discountPct?: number | null;
  saveAmount?: number | null;
  upTo?: boolean;
  free?: boolean;
  badge?: string;
  code?: string | null;
  requires?: string | null;
  tags?: string[];
}

export const GROUPS: Record<DealGroup, { section: string; label: string; category: "food" | "supermarket" | "electronics" | "ride" | "weekend" }>;
export const ONGOING_DAYS: number;
export function sgDate(ms?: number): string;
export function addDays(iso: string, n: number): string;
export function lastDay(d: Partial<WeeklyDeal>): string;
export function isActive(d: Partial<WeeklyDeal>, today?: string): boolean;
export function normalizeUrl(raw: string): string;
export function tokens(text: string): Set<string>;
export function duplicateReason(next: Partial<WeeklyDeal>, prev: Partial<WeeklyDeal>): string | null;
export function postCoversDeal(post: { text: string; moreInfoUrl: string }, deal: WeeklyDeal): boolean;
export function dropReposts<T extends { text: string }>(posts: T[]): T[];
export function validateDeal(d: Partial<WeeklyDeal>, today?: string): string[];
export function percentOff(d: Partial<WeeklyDeal>): number;
export function dollarsOff(d: Partial<WeeklyDeal>): number;
export function scoreDeal(d: Partial<WeeklyDeal>, today?: string): number;
