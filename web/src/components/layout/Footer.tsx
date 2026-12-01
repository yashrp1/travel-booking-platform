'use client';

import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Lock, CreditCard, Heart, Plane, Car } from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';

export default function Footer() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <footer
      className={`transition-colors duration-200 pt-14 pb-8 border-t ${
        isDark
          ? 'bg-[#020617] text-slate-300 border-white/10'
          : 'bg-white text-slate-600 border-slate-200'
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Top Link Columns */}
        <div
          className={`grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-8 pb-12 border-b text-xs ${
            isDark ? 'border-white/10' : 'border-slate-200'
          }`}
        >
          {/* Brand Info */}
          <div className="col-span-2 lg:col-span-2">
            <Link href="/" className="flex items-center gap-3 mb-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-[#C25E34] to-[#E07A4F] text-white shadow-sm">
                <span className="font-editorial-serif text-xl font-black italic">W</span>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`text-xl font-black tracking-tight font-sans ${
                    isDark ? 'text-white' : 'text-[#0F172A]'
                  }`}
                >
                  Wander<span className="text-[#C25E34]">Stay</span>
                </span>
              </div>
            </Link>
            <p className={`text-xs leading-relaxed max-w-sm mb-4 font-normal ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Book curated hotels, boutique homestays, outstation cabs, and intercity luxury buses across India with instant confirmation and 24x7 support.
            </p>
            <div className={`flex flex-wrap items-center gap-3 text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-amber-500" /> 100% Verified Stays
              </span>
              <span>•</span>
              <span className="flex items-center gap-1.5">
                <Lock className="h-4 w-4 text-[#C25E34]" /> Secure Checkout
              </span>
              <span>•</span>
              <span className="flex items-center gap-1.5">
                <CreditCard className="h-4 w-4 text-amber-500" /> Best Price Guarantee
              </span>
            </div>
          </div>

          {/* Hotel Destinations */}
          <div>
            <h4 className={`text-xs font-bold uppercase tracking-wider mb-3 ${isDark ? 'text-white' : 'text-[#0F172A]'}`}>
              Popular Destinations
            </h4>
            <ul className={`space-y-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              <li>
                <Link href="/hotels/listing?destination=Goa" className="hover:text-[#C25E34] transition-colors">
                  Hotels &amp; Resorts in Goa
                </Link>
              </li>
              <li>
                <Link href="/hotels/listing?destination=Jaipur" className="hover:text-[#C25E34] transition-colors">
                  Heritage Haveli in Jaipur
                </Link>
              </li>
              <li>
                <Link href="/hotels/listing?destination=Mumbai" className="hover:text-[#C25E34] transition-colors">
                  Luxury Suites in Mumbai
                </Link>
              </li>
              <li>
                <Link href="/hotels/listing?destination=Manali" className="hover:text-[#C25E34] transition-colors">
                  Snow Escapes in Manali
                </Link>
              </li>
            </ul>
          </div>

          {/* Cab Routes */}
          <div>
            <h4 className={`text-xs font-bold uppercase tracking-wider mb-3 ${isDark ? 'text-white' : 'text-[#0F172A]'}`}>
              Popular Highway Cabs
            </h4>
            <ul className={`space-y-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              <li>
                <Link href="/cabs/listing?from=New+Delhi&to=Agra" className="hover:text-[#C25E34] transition-colors">
                  Delhi &rarr; Agra Taj Express
                </Link>
              </li>
              <li>
                <Link href="/cabs/listing?from=Mumbai&to=Pune" className="hover:text-[#C25E34] transition-colors">
                  Mumbai &rarr; Pune Expressway
                </Link>
              </li>
              <li>
                <Link href="/cabs/listing?from=Bengaluru&to=Mysuru" className="hover:text-[#C25E34] transition-colors">
                  Bengaluru &rarr; Mysuru Corridor
                </Link>
              </li>
              <li>
                <Link href="/cabs/listing?from=Chandigarh&to=Shimla" className="hover:text-[#C25E34] transition-colors">
                  Chandigarh &rarr; Shimla Hills
                </Link>
              </li>
            </ul>
          </div>

          {/* Travel & Assistance */}
          <div>
            <h4 className={`text-xs font-bold uppercase tracking-wider mb-3 ${isDark ? 'text-white' : 'text-[#0F172A]'}`}>
              Traveler Resources
            </h4>
            <ul className={`space-y-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              <li>
                <Link href="/account/bookings" className="hover:text-[#C25E34] transition-colors font-semibold">
                  My Trips &amp; Vouchers
                </Link>
              </li>
              <li>
                <Link href="/buses" className="hover:text-[#C25E34] transition-colors">
                  Intercity Luxury Buses
                </Link>
              </li>
              <li>
                <Link href="/offers" className="hover:text-[#C25E34] transition-colors">
                  Bank Deals &amp; Vouchers
                </Link>
              </li>
              <li>
                <Link href="/support" className="hover:text-[#C25E34] transition-colors">
                  24x7 Help Center &amp; SOS
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Rights Bar */}
        <div className={`mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>
          <p>© 2026 WanderStay Oasis Technologies Pvt Ltd. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <a href="#privacy" className="hover:underline">Privacy Policy</a>
            <a href="#terms" className="hover:underline">Terms of Service</a>
            <a href="#sitemap" className="hover:underline">Sitemap</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
