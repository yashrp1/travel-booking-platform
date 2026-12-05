'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Hotel,
  Car,
  Bus,
  LogOut,
  ChevronDown,
  Sun,
  Moon,
  Menu,
  X,
  TicketCheck,
  Tag,
  Compass,
  LifeBuoy,
} from 'lucide-react';
import AuthModal, { CustomerProfile } from '@/components/auth/AuthModal';
import { useTheme } from '@/context/ThemeContext';
import { apiClient } from '@/lib/api-client';

export type NavTab = 'hotels' | 'cabs' | 'buses' | 'trips' | 'offers';

interface HeaderProps {
  activeTab: NavTab;
  onTabChange?: (tab: 'hotels' | 'cabs' | 'buses') => void;
  siteConfig?: {
    brandName?: string;
    enableHotels?: boolean;
    enableCabs?: boolean;
    enableBuses?: boolean;
    enableOffers?: boolean;
    enableMyTrips?: boolean;
    enableCurrencySelector?: boolean;
    enableThemeToggle?: boolean;
    announcementText?: string;
  } | null;
}

const SUPPORTED_CURRENCIES = [
  { code: 'INR', symbol: '₹', label: 'India (INR)', flag: '🇮🇳' },
  { code: 'USD', symbol: '$', label: 'United States (USD)', flag: '🇺🇸' },
  { code: 'EUR', symbol: '€', label: 'Europe (EUR)', flag: '🇪🇺' },
  { code: 'GBP', symbol: '£', label: 'United Kingdom (GBP)', flag: '🇬🇧' },
  { code: 'AED', symbol: 'د.إ', label: 'UAE (AED)', flag: '🇦🇪' },
];

export default function Header({ activeTab, onTabChange, siteConfig: propSiteConfig }: HeaderProps) {
  const { theme, toggleTheme } = useTheme();
  const pathname = usePathname();
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [user, setUser] = useState<CustomerProfile | null>(null);
  const [selectedCurrency, setSelectedCurrency] = useState(SUPPORTED_CURRENCIES[0]);
  const [isCurrencyDropdownOpen, setIsCurrencyDropdownOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [fetchedConfig, setFetchedConfig] = useState<any>(null);
  const currencyMenuRef = useRef<HTMLDivElement>(null);

  const siteConfig = propSiteConfig || fetchedConfig;

  useEffect(() => {
    if (!propSiteConfig) {
      apiClient
        .getPublicSiteConfig()
        .then((cfg) => setFetchedConfig(cfg))
        .catch(() => {});
    }
  }, [propSiteConfig]);

  useEffect(() => {
    const checkUser = () => {
      try {
        const stored = localStorage.getItem('wanderstay_customer_profile');
        if (stored) {
          setUser(JSON.parse(stored));
        } else {
          setUser(null);
        }
      } catch (e) {
        console.error(e);
      }
    };

    const checkCurrency = () => {
      try {
        const storedCur = localStorage.getItem('wanderstay_currency');
        if (storedCur) {
          const found = SUPPORTED_CURRENCIES.find((c) => c.code === storedCur);
          if (found) setSelectedCurrency(found);
        }
      } catch (e) {
        console.error(e);
      }
    };

    checkUser();
    checkCurrency();

    window.addEventListener('wanderstay_auth_changed', checkUser);
    window.addEventListener('storage', checkUser);

    const handleClickOutside = (e: MouseEvent) => {
      if (currencyMenuRef.current && !currencyMenuRef.current.contains(e.target as Node)) {
        setIsCurrencyDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      window.removeEventListener('wanderstay_auth_changed', checkUser);
      window.removeEventListener('storage', checkUser);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleLogout = () => {
    try {
      localStorage.removeItem('wanderstay_customer_profile');
      localStorage.removeItem('wanderstay_customer_token');
      window.dispatchEvent(new Event('wanderstay_auth_changed'));
    } catch (e) {
      console.error(e);
    }
    setUser(null);
  };

  const handleSelectCurrency = (cur: typeof SUPPORTED_CURRENCIES[0]) => {
    setSelectedCurrency(cur);
    setIsCurrencyDropdownOpen(false);
    try {
      localStorage.setItem('wanderstay_currency', cur.code);
    } catch (e) {
      console.error(e);
    }
  };

  const isDark = theme === 'dark';
  const isHome = pathname === '/';

  const navLinkClass = (isActive: boolean) =>
    `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold transition-all cursor-pointer ${
      isActive
        ? isDark
          ? 'bg-white/10 text-white font-bold'
          : 'bg-orange-50/90 text-[#C25E34] font-bold'
        : isDark
        ? 'text-slate-300 hover:text-white hover:bg-white/5'
        : 'text-slate-600 hover:text-[#0F172A] hover:bg-slate-100/70'
    }`;

  return (
    <>
      {siteConfig?.announcementText && (
        <div className="bg-gradient-to-r from-[#C25E34] to-[#E07A4F] text-white text-center px-4 py-1.5 text-xs font-bold tracking-wide">
          {siteConfig.announcementText}
        </div>
      )}
      <header
        className={`sticky top-0 z-40 w-full transition-colors duration-200 border-b backdrop-blur-md ${
          isDark
            ? 'bg-[#0B0F19]/90 text-white border-white/10 shadow-md'
            : 'bg-white/95 text-[#0F172A] border-slate-200/80 shadow-2xs'
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 h-16 sm:h-18 gap-4">
          {/* Brand Logo */}
          <Link href="/" className="flex items-center gap-2.5 group shrink-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-[#C25E34] to-[#E07A4F] text-white shadow-xs transition-transform group-hover:scale-105">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-5 h-5"
              >
                <path d="M4 8l4 8 4-8 4 8 4-8" />
              </svg>
            </div>
            <span className={`text-xl font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-[#0F172A]'}`}>
              {siteConfig?.brandName || 'WanderStay'}
            </span>
          </Link>

          {/* Consumer Navigation (Only traveler essentials — MMT / Goibibo pattern) */}
          <nav aria-label="Primary" className="hidden md:flex items-center gap-1.5">
            {isHome && onTabChange ? (
              <>
                {siteConfig?.enableHotels !== false && (
                  <button
                    type="button"
                    onClick={() => onTabChange('hotels')}
                    aria-current={activeTab === 'hotels' ? 'page' : undefined}
                    className={navLinkClass(activeTab === 'hotels')}
                  >
                    <Hotel aria-hidden="true" className="h-4 w-4" />
                    <span>Stays</span>
                  </button>
                )}
                {siteConfig?.enableCabs !== false && (
                  <button
                    type="button"
                    onClick={() => onTabChange('cabs')}
                    aria-current={activeTab === 'cabs' ? 'page' : undefined}
                    className={navLinkClass(activeTab === 'cabs')}
                  >
                    <Car aria-hidden="true" className="h-4 w-4" />
                    <span>Cabs</span>
                  </button>
                )}
                {siteConfig?.enableBuses !== false && (
                  <button
                    type="button"
                    onClick={() => onTabChange('buses')}
                    aria-current={activeTab === 'buses' ? 'page' : undefined}
                    className={navLinkClass(activeTab === 'buses')}
                  >
                    <Bus aria-hidden="true" className="h-4 w-4" />
                    <span>Buses</span>
                  </button>
                )}
              </>
            ) : (
              <>
                {siteConfig?.enableHotels !== false && (
                  <Link
                    href="/hotels/listing"
                    aria-current={activeTab === 'hotels' ? 'page' : undefined}
                    className={navLinkClass(activeTab === 'hotels')}
                  >
                    <Hotel aria-hidden="true" className="h-4 w-4" />
                    <span>Stays</span>
                  </Link>
                )}
                {siteConfig?.enableCabs !== false && (
                  <Link
                    href="/cabs/listing"
                    aria-current={activeTab === 'cabs' ? 'page' : undefined}
                    className={navLinkClass(activeTab === 'cabs')}
                  >
                    <Car aria-hidden="true" className="h-4 w-4" />
                    <span>Cabs</span>
                  </Link>
                )}
                {siteConfig?.enableBuses !== false && (
                  <Link
                    href="/buses"
                    aria-current={activeTab === 'buses' ? 'page' : undefined}
                    className={navLinkClass(activeTab === 'buses')}
                  >
                    <Bus aria-hidden="true" className="h-4 w-4" />
                    <span>Buses</span>
                  </Link>
                )}
              </>
            )}

            {siteConfig?.enableOffers !== false && (
              <Link
                href="/offers"
                aria-current={activeTab === 'offers' ? 'page' : undefined}
                className={navLinkClass(activeTab === 'offers')}
              >
                <Tag aria-hidden="true" className="h-4 w-4" />
                <span>Offers</span>
              </Link>
            )}

            {siteConfig?.enableMyTrips !== false && (
              <Link
                href="/account/bookings"
                aria-current={activeTab === 'trips' ? 'page' : undefined}
                className={navLinkClass(activeTab === 'trips')}
              >
                <TicketCheck aria-hidden="true" className="h-4 w-4" />
                <span>My Trips</span>
              </Link>
            )}
          </nav>

          {/* Right Traveler Utilities */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Currency Selector (only shown when explicitly enabled by Super Admin) */}
            {siteConfig?.enableCurrencySelector === true && (
            <div className="relative hidden sm:block" ref={currencyMenuRef}>
              <button
                type="button"
                aria-expanded={isCurrencyDropdownOpen}
                onClick={() => setIsCurrencyDropdownOpen(!isCurrencyDropdownOpen)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                  isDark
                    ? 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span aria-hidden="true">{selectedCurrency.flag}</span>
                <span>{selectedCurrency.code}</span>
                <ChevronDown aria-hidden="true" className="h-3 w-3 text-slate-400" />
              </button>

              {isCurrencyDropdownOpen && (
                <div
                  className={`absolute right-0 mt-2 w-48 rounded-2xl p-1.5 shadow-xl border z-50 ${
                    isDark
                      ? 'bg-[#111827] border-white/15 text-white'
                      : 'bg-white border-slate-200 text-slate-800'
                  }`}
                >
                  {SUPPORTED_CURRENCIES.map((cur) => (
                    <button
                      key={cur.code}
                      type="button"
                      onClick={() => handleSelectCurrency(cur)}
                      className={`flex items-center justify-between w-full px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                        selectedCurrency.code === cur.code
                          ? 'bg-[#C25E34]/10 text-[#C25E34] font-bold'
                          : isDark
                          ? 'hover:bg-white/5 text-slate-300'
                          : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span aria-hidden="true">{cur.flag}</span>
                        <span>{cur.code}</span>
                      </span>
                      <span className="text-[11px] text-slate-400">{cur.symbol}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            )}

            {/* Theme Toggle */}
            {siteConfig?.enableThemeToggle !== false && (
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className={`p-2 rounded-full border transition-all cursor-pointer ${
                isDark
                  ? 'border-white/15 bg-white/5 text-amber-300 hover:bg-white/10'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {isDark ? <Sun aria-hidden="true" className="h-4 w-4" /> : <Moon aria-hidden="true" className="h-4 w-4" />}
            </button>
            )}

            {/* Sign In / Account Pill */}
            {user ? (
              <div className="flex items-center gap-1.5">
                <Link
                  href="/account/bookings"
                  className={`flex items-center gap-2 rounded-full pl-1 pr-3 py-1 text-xs font-bold border transition-colors ${
                    isDark
                      ? 'bg-white/10 text-white border-white/20 hover:bg-white/15'
                      : 'bg-slate-100 text-[#0F172A] border-slate-200 hover:bg-slate-200/70'
                  }`}
                >
                  <div className="h-6 w-6 rounded-full bg-[#C25E34] text-white flex items-center justify-center text-[10px] font-extrabold">
                    {user.name.charAt(0)}
                  </div>
                  <span className="hidden sm:inline">{user.name.split(' ')[0]}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Sign Out"
                  className="rounded-full p-1.5 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                >
                  <LogOut aria-hidden="true" className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsAuthOpen(true)}
                className={`rounded-full px-5 py-2 text-xs font-bold transition-all cursor-pointer shadow-xs ${
                  isDark
                    ? 'bg-white text-[#0F172A] hover:bg-slate-200'
                    : 'bg-[#0F172A] text-white hover:bg-slate-800'
                }`}
              >
                Sign In
              </button>
            )}

            {/* Mobile Menu Button */}
            <button
              type="button"
              aria-expanded={isMobileMenuOpen}
              aria-label="Toggle navigation menu"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className={`md:hidden p-2 rounded-full border transition-colors cursor-pointer ${
                isDark
                  ? 'border-white/15 bg-white/5 text-white hover:bg-white/10'
                  : 'border-slate-200 bg-white text-[#0F172A] hover:bg-slate-50'
              }`}
            >
              {isMobileMenuOpen ? <X aria-hidden="true" className="h-4 w-4" /> : <Menu aria-hidden="true" className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Clean Responsive Mobile Menu Drawer */}
        {isMobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className={`md:hidden border-t px-4 py-3 space-y-1 text-sm font-semibold ${
              isDark ? 'bg-[#0B0F19] border-white/10 text-white' : 'bg-white border-slate-200 text-[#0F172A]'
            }`}
          >
            <Link
              href="/hotels/listing"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10"
            >
              <Hotel aria-hidden="true" className="h-4 w-4 text-[#C25E34]" />
              <span>Stays &amp; Hotels</span>
            </Link>
            <Link
              href="/cabs/listing"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10"
            >
              <Car aria-hidden="true" className="h-4 w-4 text-[#C25E34]" />
              <span>Outstation Cabs</span>
            </Link>
            <Link
              href="/buses"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10"
            >
              <Bus aria-hidden="true" className="h-4 w-4 text-[#C25E34]" />
              <span>Intercity Buses</span>
            </Link>
            <Link
              href="/offers"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10"
            >
              <Tag aria-hidden="true" className="h-4 w-4 text-[#C25E34]" />
              <span>Deals &amp; Offers</span>
            </Link>
            <Link
              href="/account/bookings"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10"
            >
              <TicketCheck aria-hidden="true" className="h-4 w-4 text-[#C25E34]" />
              <span>My Trips &amp; Saved Travelers</span>
            </Link>
            <Link
              href="/support"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10"
            >
              <LifeBuoy aria-hidden="true" className="h-4 w-4 text-[#C25E34]" />
              <span>24x7 Support</span>
            </Link>
          </nav>
        )}
      </header>

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onSuccess={(newUser) => setUser(newUser)}
      />
    </>
  );
}
