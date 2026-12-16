"use client";

import { useEffect, useRef, useState } from "react";

// December 2026 Flexar promo — runs for one month from launch.
// After PROMO_ENDS the popup no longer renders; delete this component once it has expired.
const PROMO_ENDS = new Date("2027-01-16T23:59:59+08:00");
// Shown once per browser session so returning to the home page doesn't re-open it.
const SEEN_KEY = "sgl-flexar-dec2026-popup-seen";

const APP_STORE_URL = "https://apps.apple.com/sg/app/flexar-mobility/id6758372852";
const GOOGLE_PLAY_URL = "https://play.google.com/store/apps/details?id=sg.com.flexar.user";

export default function FlexarPromoPopup() {
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (Date.now() > PROMO_ENDS.getTime()) return;
    try {
      if (sessionStorage.getItem(SEEN_KEY)) return;
      sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      /* storage unavailable (private mode etc.) — still show once */
    }
    setOpen(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="promo-overlay" onClick={() => setOpen(false)}>
      <div
        className="promo-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="promo-title"
        onClick={e => e.stopPropagation()}
      >
        <button
          ref={closeRef}
          type="button"
          className="promo-close"
          aria-label="Close"
          onClick={() => setOpen(false)}
        >
          ×
        </button>

        <div className="promo-scroll">
         <div className="promo-body">
          <div className="promo-text">
          <h2 id="promo-title" className="promo-title">
            🚗 Singapore drivers, how about unlocking up to $265 in driving rewards this December? 🎁🇸🇬
          </h2>

          <p>
            Need a car for a quick grocery run, a family outing, a Christmas shopping trip or a late-night
            drive home?
          </p>

          <p>
            With Flexar, you can pick up a car near you and return it at another designated location across
            Singapore.
          </p>

          <ul className="promo-checks">
            <li>✅ No monthly subscription</li>
            <li>✅ No deposit required</li>
            <li>✅ Available 24/7</li>
            <li>✅ No need to return to your starting location</li>
          </ul>

          <p className="promo-highlight">🎄 DECEMBER SPECIAL – Unlock up to $265!</p>

          <p>Why wait until you need a car? Download the app today and get ready for your next drive.</p>

          <p className="promo-cta-label">📲 Download Flexar now</p>

          <div className="promo-stores">
            <a href={APP_STORE_URL} target="_blank" rel="noopener noreferrer sponsored" className="promo-store-btn">
              🍎 iPhone – App Store
            </a>
            <a href={GOOGLE_PLAY_URL} target="_blank" rel="noopener noreferrer sponsored" className="promo-store-btn">
              🤖 Android – Google Play
            </a>
          </div>
          </div>

          <div className="promo-media">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/promos/flexar-december-265.webp"
            alt="Flexar December Special: unlock up to $265 in rewards — $15 onboarding voucher, extra $50 with code 2LFSYM, and $200 for referring 3 friends"
            width={800}
            height={1000}
            className="promo-image"
            loading="eager"
          />
          </div>
         </div>
        </div>
      </div>
    </div>
  );
}
