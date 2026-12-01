'use client';

import React, { useState } from 'react';
import Header from '@/components/layout/Header';
import HeroSearchContainer from '@/components/home/HeroSearchContainer';
import PopularDestinationsSection from '@/components/home/PopularDestinationsSection';
import OffersSection from '@/components/home/OffersSection';
import FeaturedHotels from '@/components/home/FeaturedHotels';
import CabFleetShowcase from '@/components/home/CabFleetShowcase';
import WhyChooseUs from '@/components/home/WhyChooseUs';
import Footer from '@/components/layout/Footer';
import { useTheme } from '@/context/ThemeContext';

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<'hotels' | 'cabs' | 'buses'>('hotels');
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <div
      className={`min-h-screen flex flex-col justify-between transition-colors duration-200 ${
        isDark ? 'bg-[#0B0F19] text-white' : 'bg-[#F8FAFC] text-[#0F172A]'
      }`}
    >
      <Header activeTab={activeTab} onTabChange={(tab) => setActiveTab(tab)} />

      <main className="flex-1 pb-16">
        {/* Clean Editorial Travel Hero + Connected Multi-Booking Search Bar */}
        <section className="relative z-10 overflow-hidden pt-7 sm:pt-9 lg:pt-10 pb-8 sm:pb-10 lg:pb-12">
          <div className="absolute inset-0 z-0 pointer-events-none">
            <img
              src="/images/hero-mountains.jpg"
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
                isDark ? 'from-[#0B0F19] to-transparent' : 'from-[#F8FAFC] to-transparent'
              }`}
            />
          </div>

          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-left">
              <div className="max-w-[620px]">
                <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.22em] block mb-1.5 font-sans text-[#C25E34]">
                  TRAVEL MADE SIMPLE
                </span>

                <h1
                  className={`text-[30px] sm:text-[38px] lg:text-[44px] font-editorial-serif font-bold tracking-tight leading-[1.08] ${
                    isDark ? 'text-white' : 'text-[#0F172A]'
                  }`}
                >
                  Discover Stays &amp; Rides <br className="hidden sm:inline" />
                  for Your{' '}
                  <span className="text-[#C25E34]">Next Journey</span>
                </h1>

                <p
                  className={`mt-2 text-xs sm:text-sm max-w-md font-normal leading-relaxed ${
                    isDark ? 'text-slate-300' : 'text-slate-600'
                  }`}
                >
                  From boutique stays to outstation cabs and express buses — plan your perfect trip, all in one place.
                </p>
              </div>

              <div className="mt-5 sm:mt-6 w-full max-w-[920px]">
                <HeroSearchContainer
                  activeCategory={activeTab}
                  onCategoryChange={(tab) => setActiveTab(tab)}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Popular Destinations */}
        <div className="pt-2 sm:pt-4">
          <PopularDestinationsSection />
        </div>

        {/* Active Offers & Vouchers */}
        <OffersSection />

        {/* Featured Hotels & Homestays */}
        <FeaturedHotels />

        {/* Commercial Cab Fleet Showcase */}
        <CabFleetShowcase />

        {/* Why Choose Us */}
        <WhyChooseUs />
      </main>

      <Footer />
    </div>
  );
}
