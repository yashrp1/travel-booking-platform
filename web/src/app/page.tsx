'use client';

import React, { useState, useEffect } from 'react';
import Header from '@/components/layout/Header';
import HeroSearchContainer from '@/components/home/HeroSearchContainer';
import { ServiceVerticalsGrid } from '@/components/home/ServiceVerticalsGrid';
import PopularDestinationsSection from '@/components/home/PopularDestinationsSection';
import OffersSection from '@/components/home/OffersSection';
import FeaturedHotels from '@/components/home/FeaturedHotels';
import CabFleetShowcase from '@/components/home/CabFleetShowcase';
import WhyChooseUs from '@/components/home/WhyChooseUs';
import Footer from '@/components/layout/Footer';
import { useTheme } from '@/context/ThemeContext';
import { apiClient } from '@/lib/api-client';

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<'hotels' | 'cabs' | 'buses'>('hotels');
  const [siteConfig, setSiteConfig] = useState<any>(null);
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  useEffect(() => {
    apiClient
      .getPublicSiteConfig()
      .then((cfg) => {
        setSiteConfig(cfg);
        if (cfg) {
          if (cfg.enableHotels === false && cfg.enableCabs !== false) {
            setActiveTab('cabs');
          } else if (cfg.enableHotels === false && cfg.enableCabs === false && cfg.enableBuses !== false) {
            setActiveTab('buses');
          }
        }
      })
      .catch(() => {});
  }, []);

  if (siteConfig?.maintenanceMode) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F4F6FA] dark:bg-[#0B0F19] px-6 text-center">
        <div className="max-w-md rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/10 p-8 shadow-xl space-y-3">
          <span className="inline-block px-3 py-1 rounded-full bg-orange-100 text-[#C25E34] text-xs font-extrabold uppercase tracking-wider">
            Scheduled Maintenance
          </span>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            WanderStay is Upgrading
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            We are performing scheduled platform maintenance. Existing bookings remain safe and will be back online shortly.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen flex flex-col justify-between transition-colors duration-200 ${
        isDark ? 'bg-[#0B0F19] text-white' : 'bg-[#F4F6FA] text-[#0F172A]'
      }`}
    >
      <Header activeTab={activeTab} onTabChange={(tab) => setActiveTab(tab)} siteConfig={siteConfig} />

      <main className="flex-1 pb-16">
        {/* Clean Editorial Travel Hero + Connected Multi-Booking Search Bar */}
        <section className="relative z-10 overflow-hidden pt-7 sm:pt-9 lg:pt-10 pb-8 sm:pb-10 lg:pb-12">
          <div className="absolute inset-0 z-0 pointer-events-none">
            <img
              src={siteConfig?.heroImageUrl || '/images/hero-mountains.jpg'}
              alt="Mountain Traveler Journey"
              className={`h-full w-full object-cover object-[78%_30%] transition-opacity duration-500 ${
                isDark ? 'opacity-35 filter saturate-110' : 'opacity-100'
              }`}
            />
            {isDark ? (
              <div className="absolute inset-0 bg-gradient-to-r from-[#0B0F19]/95 via-[#0B0F19]/70 via-55% to-transparent" />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-r from-[#F8FAFC]/92 via-[#F8FAFC]/50 via-48% to-transparent" />
            )}
            <div
              className={`absolute bottom-0 inset-x-0 h-8 bg-gradient-to-t ${
                isDark ? 'from-[#0B0F19] to-transparent' : 'from-[#F4F6FA] to-transparent'
              }`}
            />
          </div>

          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-left">
              <div className="max-w-[640px]">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 dark:bg-white/10 backdrop-blur-xs border border-slate-200/80 dark:border-white/15 px-3 py-1 text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.18em] mb-2.5 font-sans text-[#C25E34]">
                  {siteConfig?.heroTagline || 'TRAVEL MADE SIMPLE'}
                </span>

                <h1
                  className={`text-[30px] sm:text-[40px] lg:text-[46px] font-editorial-serif font-bold tracking-tight leading-[1.08] ${
                    isDark ? 'text-white' : 'text-[#0F172A]'
                  }`}
                >
                  {siteConfig?.heroTitle || 'Discover Stays & Rides for Your Next Journey'}
                </h1>

                <p
                  className={`mt-2.5 text-xs sm:text-sm max-w-lg font-normal leading-relaxed ${
                    isDark ? 'text-slate-300' : 'text-slate-700'
                  }`}
                >
                  {siteConfig?.heroSubtitle ||
                    'Book verified boutique stays, highway chauffeur cabs, and luxury intercity buses — all in one seamless trip planner.'}
                </p>
              </div>

              {(siteConfig?.enableHotels !== false ||
                siteConfig?.enableCabs !== false ||
                siteConfig?.enableBuses !== false) && (
                <div className="mt-5 sm:mt-6 w-full max-w-5xl">
                  <HeroSearchContainer
                    activeCategory={activeTab}
                    onCategoryChange={(tab) => setActiveTab(tab)}
                    siteConfig={siteConfig}
                  />
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                <span className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Instant Confirmation
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#C25E34]" />
                  Zero-Cancellation Protection
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#C25E34]" />
                  SAC 9963/9964 GST Invoices
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  24×7 Traveler Support
                </span>
              </div>
            </div>
          </div>
        </section>

        <ServiceVerticalsGrid />

        {/* Super Admin Controlled Dynamic Sections */}
        {siteConfig?.showPopularDestinations !== false && siteConfig?.enableHotels !== false && (
          <div className="pt-2 sm:pt-4">
            <PopularDestinationsSection siteConfig={siteConfig} />
          </div>
        )}

        {siteConfig?.showOffersSection !== false && siteConfig?.enableOffers !== false && <OffersSection />}

        {siteConfig?.showFeaturedHotels !== false && siteConfig?.enableHotels !== false && <FeaturedHotels />}

        {siteConfig?.showCabFleetShowcase !== false && siteConfig?.enableCabs !== false && <CabFleetShowcase />}

        {siteConfig?.showWhyChooseUs !== false && <WhyChooseUs />}
      </main>

      <Footer />
    </div>
  );
}
