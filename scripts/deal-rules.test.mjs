// node --test scripts/
import test from "node:test";
import assert from "node:assert/strict";
import { duplicateReason, postCoversDeal, dropReposts, validateDeal, isActive } from "../lib/dealRules.mjs";

const base = { group: "food", merchant: "Takagi Ramen", title: "1-for-1 Tori Karaage Don at $9.90 nett", url: "https://spill.sg/p/takagi", validFrom: "2026-12-16", validUntil: "2026-12-30" };

test("reworded offer from another source is a duplicate", () => {
  assert.ok(duplicateReason({ ...base, title: "Buy 1 get 1 free Tori Karaage Don ($9.90)", url: "https://eatbook.sg/takagi-deal", validFrom: null }, base));
});
test("tracking parameters do not hide a duplicate link", () => {
  assert.ok(duplicateReason({ ...base, title: "Tori Karaage Don 1-for-1 bowl", url: "https://www.spill.sg/p/takagi/?utm_source=x" }, base));
});
test("same code from the same merchant is a duplicate; a different code is not", () => {
  const g = { group: "ride-hailing", merchant: "Grab", title: "$5 off rides", url: "https://a.sg/grab", code: "MCGRAB" };
  assert.ok(duplicateReason({ ...g, title: "Mastercard ride voucher", code: "mcgrab" }, g));
  assert.equal(duplicateReason({ ...g, code: "UPISG5" }, g), null);
});
test("different products from one merchant are both kept", () => {
  assert.equal(duplicateReason({ ...base, title: "1-for-1 Tonkotsu Ramen on Mondays" }, base), null);
});
test("a fresh run after the old one ended may be posted again", () => {
  assert.equal(duplicateReason({ ...base, validFrom: "2027-01-05", validUntil: "2027-01-20" }, base), null);
  assert.ok(duplicateReason({ ...base, validFrom: "2026-12-20", validUntil: "2027-01-20" }, base));
});
test("nightly Telegram posts covering the same deal are spotted", () => {
  const text = "🍜 Takagi Ramen: 1-for-1 Tori Karaage Don for $9.90 nett! All outlets #deals";
  assert.ok(postCoversDeal({ text, moreInfoUrl: "https://x.sg/1" }, base));
  assert.ok(!postCoversDeal({ text: "Takagi Ramen opens a new outlet in Bedok #deals", moreInfoUrl: "https://x.sg/2" }, base));
  assert.ok(!postCoversDeal({ text: "Marrybrown 1-for-1 chicken burger #deals", moreInfoUrl: "https://x.sg/3" }, base));
});
test("reposted Telegram messages collapse to one", () => {
  const p = { text: "KOI 1-for-1 golden bubble milk tea at Jurong Point outlet" };
  assert.equal(dropReposts([p, { ...p }, { text: "LiHO $2 brown sugar pearl milk at Bugis Junction" }]).length, 2);
});
test("expired, unproven or mispriced deals are rejected", () => {
  const ok = { ...base, summary: "x", sourceUrl: "https://a.sg", checkedOn: "2026-12-25", discountPct: 50 };
  assert.deepEqual(validateDeal(ok, "2026-12-25"), []);
  assert.ok(validateDeal({ ...ok, validUntil: "2026-12-24" }, "2026-12-25").length);
  assert.ok(validateDeal({ ...ok, validUntil: null }, "2026-12-25").length);
  assert.ok(validateDeal({ ...ok, discountPct: undefined }, "2026-12-25").length);
  assert.ok(validateDeal({ ...ok, price: 50, usualPrice: 100, discountPct: 70 }, "2026-12-25").length);
  assert.ok(isActive(ok, "2026-12-30") && !isActive(ok, "2026-12-31"));
});
