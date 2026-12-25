import type { Metadata } from "next";
import WeekendClient from "./WeekendClient";
import SeoBlock from "@/components/seo/SeoBlock";
import { getWeekendDeals } from "@/lib/dealsData";

// Deals are rendered on the server so search engines see them in the HTML.
// Telegram posts refresh nightly (cache tag); the page re-renders hourly so ended weekly deals drop off.
export const revalidate = 3600;

// An empty deal page is thin content — keep it out of Google's index until deals return.
export async function generateMetadata(): Promise<Metadata> {
  const { deals } = await getWeekendDeals();
  return deals.length > 0 ? {} : { robots: { index: false, follow: true } };
}

export default async function Page() {
  const initial = await getWeekendDeals();
  return (
    <>
      <WeekendClient initial={initial} />
      <SeoBlock page="weekend" />
    </>
  );
}
