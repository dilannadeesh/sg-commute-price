"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import NavBar from "@/components/NavBar";
import FlexarPromoPopup from "@/components/FlexarPromoPopup";
import DealCard from "@/components/DealCard";
import AirlineDealCard from "@/components/AirlineDealCard";
import type { Deal, AirlineDeal } from "@/lib/types";

function SectionHeader({ title, emoji, href }: { title: string; emoji: string; href: string }) {
  return (
    <div className="home-section-header">
      <div className="home-section-title">
        <span className="home-section-emoji">{emoji}</span>
        <h2 className="home-section-heading">{title}</h2>
      </div>
      <Link href={href} className="home-see-all">
        See all →
      </Link>
    </div>
  );
}

export interface HomePreviews { food: Deal[]; supermarket: Deal[]; electronics: Deal[]; rides: Deal[]; airline: AirlineDeal[] }

export default function HomePage({ hotDeals, lifestyle, previews }: { hotDeals?: React.ReactNode; lifestyle?: React.ReactNode; previews?: HomePreviews }) {
  const [foodDeals, setFoodDeals]               = useState<Deal[]>(previews?.food ?? []);
  const [supermarketDeals, setSupermarketDeals] = useState<Deal[]>(previews?.supermarket ?? []);
  const [electronicsDeals, setElectronicsDeals] = useState<Deal[]>(previews?.electronics ?? []);
  const [airlineDeals, setAirlineDeals]         = useState<AirlineDeal[]>(previews?.airline ?? []);

  const ssr = !!previews;
  const [loadingStates, setLoadingStates] = useState({
    food: !ssr, supermarket: !ssr, electronics: !ssr, airline: !ssr,
  });

  useEffect(() => {
    if (ssr) return; // server-rendered — no client fetch needed
    Promise.allSettled([
      fetch("/api/deals").then(r => r.json()),
      fetch("/api/supermarket-deals").then(r => r.json()),
      fetch("/api/electronics-deals").then(r => r.json()),
      fetch("/api/airline-deals").then(r => r.json()),
    ]).then(([food, super_, elec, airline]) => {
      if (food.status === "fulfilled")    setFoodDeals((food.value.deals ?? []).slice(0, 3));
      if (super_.status === "fulfilled")  setSupermarketDeals((super_.value.deals ?? []).slice(0, 3));
      if (elec.status === "fulfilled")    setElectronicsDeals((elec.value.deals ?? []).slice(0, 3));
      if (airline.status === "fulfilled") setAirlineDeals((airline.value.deals ?? []).slice(0, 3));
      setLoadingStates({ food: false, supermarket: false, electronics: false, airline: false });
    });
  }, []);

  return (
    <div className="cpc-app">
      <NavBar />
      <FlexarPromoPopup />

      {/* Hero */}
      <div className="home-hero">
        <div className="home-hero-inner">
          <div className="cpc-hero-eyebrow">Singapore&apos;s best deals — updated nightly</div>
          <h1 className="cpc-hero-title">Today&apos;s Best Deals in Singapore</h1>
          <p className="cpc-hero-sub">
            Food, supermarket, electronics &amp; airline deals in Singapore, plus guides to
            malls, hotels, getting around, driving and weekend plans — so you never miss a bargain.
          </p>

          {/* This week's top 5 (server-rendered, chosen by the weekly job) */}
          {hotDeals}

          {/* Category nav cards */}
          <div className="home-cat-grid">
            <Link href="/food-deals" className="home-cat-card home-cat-food">
              <span className="home-cat-emoji">🍔</span>
              <span className="home-cat-label">Food Deals</span>
              <span className="home-cat-sub">Restaurants &amp; promos</span>
            </Link>
            <Link href="/supermarket-deals" className="home-cat-card home-cat-super">
              <span className="home-cat-emoji">🛒</span>
              <span className="home-cat-label">Supermarket</span>
              <span className="home-cat-sub">FairPrice, Giant &amp; more</span>
            </Link>
            <Link href="/electronics-deals" className="home-cat-card home-cat-elec">
              <span className="home-cat-emoji">📱</span>
              <span className="home-cat-label">Electronics</span>
              <span className="home-cat-sub">Phones, laptops &amp; gadgets</span>
            </Link>
            <Link href="/airline-deals" className="home-cat-card home-cat-air">
              <span className="home-cat-emoji">✈️</span>
              <span className="home-cat-label">Airline Deals</span>
              <span className="home-cat-sub">Flights from Changi (SIN)</span>
            </Link>
            <Link href="/malls" className="home-cat-card home-cat-malls">
              <span className="home-cat-emoji">🛍️</span>
              <span className="home-cat-label">Shopping Malls</span>
              <span className="home-cat-sub">By region &amp; MRT</span>
            </Link>
            <Link href="/hotels" className="home-cat-card home-cat-hotels">
              <span className="home-cat-emoji">🏨</span>
              <span className="home-cat-label">Hotels</span>
              <span className="home-cat-sub">Budget to 5-star prices</span>
            </Link>
            <Link href="/automobile" className="home-cat-card home-cat-auto">
              <span className="home-cat-emoji">🚗</span>
              <span className="home-cat-label">Automobile</span>
              <span className="home-cat-sub">COE results &amp; car events</span>
            </Link>
            <Link href="/travel" className="home-cat-card home-cat-travel">
              <span className="home-cat-emoji">🚇</span>
              <span className="home-cat-label">Travelling in SG</span>
              <span className="home-cat-sub">MRT vs Grab, Gojek &amp; more</span>
            </Link>
            <Link href="/new-driver" className="home-cat-card home-cat-driver">
              <span className="home-cat-emoji">🚘</span>
              <span className="home-cat-label">New Driver</span>
              <span className="home-cat-sub">Rules, licence &amp; BTT test</span>
            </Link>
            <Link href="/weekend" className="home-cat-card home-cat-weekend">
              <span className="home-cat-emoji">🎉</span>
              <span className="home-cat-label">This Weekend</span>
              <span className="home-cat-sub">What to do in Singapore</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Featured video */}
      <section className="home-section home-section-alt" id="singapore-2027">
        <div className="home-section-inner">
          <div className="home-section-header">
            <div className="home-section-title">
              <span className="home-section-emoji" aria-hidden>🇸🇬</span>
              <h2 className="home-section-heading">What Changes in Singapore in 2027</h2>
            </div>
          </div>
          <div className="home-video">
            <iframe
              src="https://www.youtube.com/embed/oHVl2sBjy_I?si=OL9CyfT7Ka2F9PGU"
              title="What Changes in Singapore in 2027 (YouTube video)"
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          </div>
        </div>
      </section>

      {/* Food Deals section */}
      <section className="home-section">
        <div className="home-section-inner">
          <SectionHeader title="Food Deals" emoji="🍔" href="/food-deals" />
          {loadingStates.food ? (
            <div className="home-deals-loading">
              <div className="deals-spinner" /><p>Loading food deals…</p>
            </div>
          ) : foodDeals.length > 0 ? (
            <div className="deals-grid home-preview-grid">
              {foodDeals.map(deal => <DealCard key={deal.id} deal={deal} category="food" />)}
            </div>
          ) : (
            <p className="home-empty">No food deals right now — check back tonight!</p>
          )}
        </div>
      </section>

      {/* Supermarket section */}
      <section className="home-section home-section-alt">
        <div className="home-section-inner">
          <SectionHeader title="Supermarket Deals" emoji="🛒" href="/supermarket-deals" />
          {loadingStates.supermarket ? (
            <div className="home-deals-loading">
              <div className="deals-spinner" /><p>Loading supermarket deals…</p>
            </div>
          ) : supermarketDeals.length > 0 ? (
            <div className="deals-grid home-preview-grid">
              {supermarketDeals.map(deal => <DealCard key={deal.id} deal={deal} category="supermarket" />)}
            </div>
          ) : (
            <p className="home-empty">No supermarket deals right now — check back tonight!</p>
          )}
        </div>
      </section>

      {/* Electronics section */}
      <section className="home-section">
        <div className="home-section-inner">
          <SectionHeader title="Electronics Deals" emoji="📱" href="/electronics-deals" />
          {loadingStates.electronics ? (
            <div className="home-deals-loading">
              <div className="deals-spinner" /><p>Loading electronics deals…</p>
            </div>
          ) : electronicsDeals.length > 0 ? (
            <div className="deals-grid home-preview-grid">
              {electronicsDeals.map(deal => <DealCard key={deal.id} deal={deal} category="electronics" />)}
            </div>
          ) : (
            <p className="home-empty">No electronics deals right now — check back tonight!</p>
          )}
        </div>
      </section>

      {/* Ride-hailing & car sharing section (weekly deals only) */}
      {!!previews?.rides.length && (
        <section className="home-section home-section-alt">
          <div className="home-section-inner">
            <SectionHeader title="Ride & Car Sharing Deals" emoji="🚕" href="/ride-deals" />
            <div className="deals-grid home-preview-grid">
              {previews.rides.map(deal => <DealCard key={deal.id} deal={deal} category="ride" />)}
            </div>
          </div>
        </section>
      )}

      {/* Airline Deals section */}
      <section className="home-section">
        <div className="home-section-inner">
          <SectionHeader title="Airline Deals from Singapore" emoji="✈️" href="/airline-deals" />
          {loadingStates.airline ? (
            <div className="home-deals-loading">
              <div className="deals-spinner" /><p>Loading airline deals…</p>
            </div>
          ) : airlineDeals.length > 0 ? (
            <div className="deals-grid home-preview-grid">
              {airlineDeals.map(deal => <AirlineDealCard key={deal.id} deal={deal} />)}
            </div>
          ) : (
            <p className="home-empty">No airline deals right now — check back tonight!</p>
          )}
        </div>
      </section>

      {/* Shopping malls, hotels & automobile (server-rendered, refreshed weekly) */}
      {lifestyle}

    </div>
  );
}
