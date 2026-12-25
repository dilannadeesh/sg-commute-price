import { unstable_cache } from "next/cache";
import type { Deal, AirlineDeal } from "./types";
import { mergeWeekly, weeklyDealsFor, weeklyUpdatedAt, type WeeklySection } from "./weeklyDeals";
import { GET as foodGET } from "@/app/api/deals/route";
import { GET as supermarketGET } from "@/app/api/supermarket-deals/route";
import { GET as electronicsGET } from "@/app/api/electronics-deals/route";
import { GET as airlineGET } from "@/app/api/airline-deals/route";
import { GET as weekendGET } from "@/app/api/weekend/route";

export interface DealsPayload<T> { deals: T[]; updatedAt: string; source: string }

// Server-side access to the same data the /api routes serve, cached for a day and tagged
// so the nightly refresh crons (revalidateTag) rebuild the pages with fresh deals.
function cached<T>(handler: () => Promise<Response>, key: string, tag: string) {
  return unstable_cache(
    async (): Promise<DealsPayload<T>> => {
      try {
        const data = (await (await handler()).json()) as DealsPayload<T>;
        return { deals: data.deals ?? [], updatedAt: data.updatedAt, source: data.source };
      } catch {
        return { deals: [], updatedAt: new Date().toISOString(), source: "unavailable" };
      }
    },
    [key],
    { revalidate: 86400, tags: [tag] },
  );
}

// Weekly deals are merged outside the cache: a new deployment brings new weekly deals, and
// the Telegram cache would otherwise keep serving the old list until the next nightly run.
function withWeekly(load: () => Promise<DealsPayload<Deal>>, section: WeeklySection) {
  return async (): Promise<DealsPayload<Deal>> => {
    const data = await load();
    return { ...data, deals: mergeWeekly(section, data.deals) };
  };
}

export const getFoodDeals        = withWeekly(cached<Deal>(foodGET, "ssr-food-deals-v1", "deals"), "/food-deals");
export const getSupermarketDeals = withWeekly(cached<Deal>(supermarketGET, "ssr-supermarket-deals-v1", "supermarket-deals"), "/supermarket-deals");
export const getElectronicsDeals = withWeekly(cached<Deal>(electronicsGET, "ssr-electronics-deals-v1", "electronics-deals"), "/electronics-deals");
export const getAirlineDeals     = cached<AirlineDeal>(airlineGET, "ssr-airline-deals-v1", "airline-deals");
export const getWeekendDeals     = withWeekly(cached<Deal>(weekendGET, "ssr-weekend-v1", "weekend"), "/weekend");

/** Ride-hailing and car sharing have no Telegram source: weekly deals only. */
export function getRideDeals(): DealsPayload<Deal> {
  return { deals: weeklyDealsFor("/ride-deals"), updatedAt: weeklyUpdatedAt ?? new Date().toISOString(), source: "weekly" };
}
