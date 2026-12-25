"use client";

import { useState } from "react";
import { validityLabel } from "@/components/DealCard";
import { dealImageCandidates } from "@/lib/dealImages";
import type { HotDeal } from "@/lib/weeklyDeals";

const EMOJI: Record<HotDeal["category"], string> = { food: "🍽️", supermarket: "🛒", electronics: "📱", ride: "🚕", weekend: "🎉" };

function HotCard({ deal, rank }: { deal: HotDeal; rank: number }) {
  const w = deal.weekly!;
  const images = dealImageCandidates(deal.category, deal.tags, deal.text);
  const [idx, setIdx] = useState(0);
  return (
    <li className="hot-item">
      <a href={deal.moreInfoUrl} target="_blank" rel="noopener noreferrer" className="hot-card">
        <span className="hot-img">
          <span className="hot-emoji" aria-hidden>{EMOJI[deal.category]}</span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {images[idx] && <img key={images[idx]} src={images[idx]} alt="" decoding="async"
            // An image that failed before hydration never fires onError, so check it on mount.
            ref={el => { if (el?.complete && el.naturalWidth === 0) setIdx(i => i + 1); }}
            onError={() => setIdx(i => i + 1)} />}
          <span className="hot-rank"><span className="hot-sr">Number </span>{rank}</span>
          {w.badge && <span className="deal-badge">{w.badge}</span>}
        </span>
        <span className="hot-body">
          <span className="hot-merchant">{w.merchant}</span>
          <span className="hot-title">{w.title}</span>
          {deal.why && <span className="hot-why">{deal.why}</span>}
          <span className="hot-foot">
            {w.code && <span>Code <strong>{w.code}</strong></span>}
            {w.requires && <span>For: {w.requires}</span>}
            <span suppressHydrationWarning>{validityLabel(w)}</span>
          </span>
        </span>
      </a>
    </li>
  );
}

/** Home page top section: the five strongest deals of the week, best first. */
export default function HotDeals({ deals, updatedAt }: { deals: HotDeal[]; updatedAt: string | null }) {
  if (deals.length === 0) return null;
  return (
    <section className="hot-deals" aria-labelledby="hot-deals-h">
      <div className="hot-head">
        <h2 id="hot-deals-h">🔥 Hot Deals</h2>
        <p>
          {deals.length === 5 ? "Top 5" : "Top picks"} this week
          {updatedAt && ` ·  ${new Date(updatedAt).toLocaleDateString("en-SG", { day: "numeric", month: "short", timeZone: "Asia/Singapore" })}`}
        </p>
      </div>
      <ol className="hot-list">
        {deals.map((d, i) => <HotCard key={d.id} deal={d} rank={i + 1} />)}
      </ol>
    </section>
  );
}
