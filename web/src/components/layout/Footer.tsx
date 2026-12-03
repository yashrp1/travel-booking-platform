'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ShieldCheck, Lock, CreditCard, Phone, Mail } from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';
import { apiClient, DestinationResponse } from '@/lib/api-client';

export default function Footer() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [siteConfig, setSiteConfig] = useState<any>(null);
  const [destinations, setDestinations] = useState<DestinationResponse[]>([]);

  useEffect(() => {
    apiClient.getPublicSiteConfig().then(setSiteConfig).catch(() => {});
    apiClient.getDestinations('').then((list) => {
      if (Array.isArray(list)) setDestinations(list.slice(0, 4));
    }).catch(() => {});
  }, []);

  const brandName = siteConfig?.brandName || 'WanderStay';

  return (
    <footer
      className={`transition-colors duration-200 pt-14 pb-8 border-t ${
        isDark
          ? 'bg-[#020617] text-slate-300 border-white/10'
          : 'bg-white text-slate-600 border-slate-200'
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div
          className={`grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-8 pb-12 border-b text-xs ${
            isDark ? 'border-white/10' : 'border-slate-200'
          }`}
        >
          {/* Brand Info */}
          <div className="col-span-2 lg:col-span-2">
            <Link href="/" className="flex items-center gap-3 mb-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-[#C25E34] to-[#E07A4F] text-white shadow-sm">
                <span className="font-editorial-serif text-xl font-black italic">
                  {brandName.charAt(0).toUpperCase()}
                </span>
              </div>
              <span
                className={`text-xl font-black tracking-tight font-sans ${
                  isDark ? 'text-white' : 'text-[#0F172A]'
                }`}
              >
                {brandName}
              </span>
            </Link>
            <p className={`text-xs leading-relaxed max-w-sm mb-4 font-normal ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {siteConfig?.footerTagline ||
                'Book curated hotels, boutique homestays, outstation cabs, and intercity luxury buses across India with instant confirmation and 24x7 support.'}
            </p>
            <div className={`flex flex-wrap items-center gap-3 text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-amber-500" /> Verified Partners
              </span>
              <span>•</span>
              <span className="flex items-center gap-1.5">
                <Lock className="h-4 w-4 text-[#C25E34]" /> Secure Checkout
              </span>
              <span>•</span>
              <span className="flex items-center gap-1.5">
                <CreditCard className="h-4 w-4 text-amber-500" /> Instant Confirmation
              </span>
            </div>
          </div>

          {/* Live Destinations (only when Hotels enabled & DB has cities) */}
          {siteConfig?.enableHotels !== false && destinations.length > 0 && (
            <div>
              <h4 className={`text-xs font-bold uppercase tracking-wider mb-3 ${isDark ? 'text-white' : 'text-[#0F172A]'}`}>
                Active Destinations
              </h4>
              <ul className={`space-y-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {destinations.map((dest) => (
                  <li key={dest.id || dest.name}>
                    <Link
                      href={`/hotels/listing?destination=${encodeURIComponent(dest.name)}`}
                      className="hover:text-[#C25E34] transition-colors"
                    >
                      Stays in {dest.name} ({dest.hotelCount})
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Services */}
          <div>
            <h4 className={`text-xs font-bold uppercase tracking-wider mb-3 ${isDark ? 'text-white' : 'text-[#0F172A]'}`}>
              Travel Services
            </h4>
            <ul className={`space-y-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {siteConfig?.enableHotels !== false && (
                <li>
                  <Link href="/hotels/listing" className="hover:text-[#C25E34] transition-colors">
                    Hotels &amp; Stays
                  </Link>
                </li>
              )}
              {siteConfig?.enableCabs !== false && (
                <li>
                  <Link href="/cabs/listing" className="hover:text-[#C25E34] transition-colors">
                    Outstation Cabs
                  </Link>
                </li>
              )}
              {siteConfig?.enableBuses !== false && (
                <li>
                  <Link href="/buses" className="hover:text-[#C25E34] transition-colors">
                    Intercity Buses
                  </Link>
                </li>
              )}
              {siteConfig?.enableOffers !== false && (
                <li>
                  <Link href="/offers" className="hover:text-[#C25E34] transition-colors">
                    Offers &amp; Coupons
                  </Link>
                </li>
              )}
            </ul>
          </div>

          {/* Traveler Support */}
          <div>
            <h4 className={`text-xs font-bold uppercase tracking-wider mb-3 ${isDark ? 'text-white' : 'text-[#0F172A]'}`}>
              Traveler Assistance
            </h4>
            <ul className={`space-y-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {siteConfig?.enableMyTrips !== false && (
                <li>
                  <Link href="/account/bookings" className="hover:text-[#C25E34] transition-colors font-semibold">
                    My Trips &amp; Vouchers
                  </Link>
                </li>
              )}
              <li>
                <Link href="/support" className="hover:text-[#C25E34] transition-colors">
                  24x7 Help Center
                </Link>
              </li>
              <li className="flex items-center gap-1.5 pt-1">
                <Mail className="h-3.5 w-3.5 text-[#C25E34]" />
                <span>{siteConfig?.supportEmail || 'support@wanderstay.com'}</span>
              </li>
              <li className="flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5 text-[#C25E34]" />
                <span>{siteConfig?.supportPhone || '+91 1800-102-9876'}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© 2026 {siteConfig?.legalEntityName || `${brandName} Travel Technologies`}. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link href="/support" className="hover:underline">Help &amp; Support</Link>
            {siteConfig?.enableOffers !== false && (
              <Link href="/offers" className="hover:underline">Active Deals</Link>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
