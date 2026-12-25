import { renderOgImage } from "../../lib/og";

export const alt = "Ride and car sharing deals in Singapore — SGliving";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return renderOgImage({
    eyebrow: "Ride Deals",
    title: "Ride & car sharing deals",
    subtitle: "Promo codes for Grab, TADA, Gojek, GetGo & Tribecar, checked weekly.",
  });
}
