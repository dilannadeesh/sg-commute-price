import type { Deal } from "./types";
import store from "@/data/weekly-deals.json";
import hotStore from "@/data/hot-deals.json";
import { GROUPS, isActive, postCoversDeal, dropReposts, scoreDeal, type WeeklyDeal } from "./dealRules.mjs";

// Deals found by the weekly job (see docs/weekly-deals.md). The JSON ships with each
// deployment; ended deals are filtered out here every time a page re-renders.
const ALL = store.deals as unknown as WeeklyDeal[];
export type WeeklySection = "/food-deals" | "/supermarket-deals" | "/electronics-deals" | "/ride-deals" | "/weekend";

// Telegram ids are small message numbers, so weekly ids start far above them.
const numericId = (id: string) => 1_000_000_000 + (parseInt(id.slice(1, 9), 16) % 1_000_000_000);

function toDeal(d: WeeklyDeal): Deal {
  const tags = d.tags ?? [];
  return {
    id: numericId(d.id),
    text: `${d.merchant} ${d.title} ${d.summary} ${d.code ?? ""} ${tags.join(" ")}`,
    excerpt: `${d.merchant}: ${d.title}`,
    date: d.postedAt,
    tags,
    telegramUrl: d.url,
    moreInfoUrl: d.url,
    weekly: {
      id: d.id,
      merchant: d.merchant,
      title: d.title,
      summary: d.summary,
      badge: d.badge,
      code: d.code ?? undefined,
      requires: d.requires ?? undefined,
      validFrom: d.validFrom ?? undefined,
      validUntil: d.validUntil ?? undefined,
    },
  };
}

function activeIn(section: WeeklySection): WeeklyDeal[] {
  return ALL
    .filter(d => GROUPS[d.group].section === section && isActive(d))
    .sort((a, b) => b.postedAt.localeCompare(a.postedAt) || scoreDeal(b) - scoreDeal(a));
}

export function weeklyDealsFor(section: WeeklySection): Deal[] {
  return activeIn(section).map(toDeal);
}

/** Weekly deals + nightly Telegram posts, newest first, with every offer shown only once. */
export function mergeWeekly(section: WeeklySection, posts: Deal[]): Deal[] {
  const weekly = activeIn(section);
  const rest = dropReposts(posts).filter(p => !weekly.some(w => postCoversDeal(p, w)));
  return [...weekly.map(toDeal), ...rest].sort((a, b) => +new Date(b.date) - +new Date(a.date));
}

export interface HotDeal extends Deal {
  why: string;
  category: (typeof GROUPS)[keyof typeof GROUPS]["category"];
  groupLabel: string;
  section: string;
}

/** This week's top 5. A reserve steps in when a pick has ended. */
export function getHotDeals(count = 5): HotDeal[] {
  const list = [...hotStore.picks, ...hotStore.reserves] as { id: string; why?: string }[];
  return list
    .flatMap(p => {
      const d = ALL.find(x => x.id === p.id);
      if (!d || !isActive(d)) return [];
      const g = GROUPS[d.group];
      return [{ ...toDeal(d), why: p.why ?? "", category: g.category, groupLabel: g.label, section: g.section }];
    })
    .slice(0, count);
}

export const weeklyUpdatedAt: string | null = store.lastRunAt;
