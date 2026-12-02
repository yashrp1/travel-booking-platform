'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Hotel,
  Car,
  Bus,
  Calendar,
  User,
  MapPin,
  Clock,
  ArrowRightLeft,
  Search,
  Navigation,
  Repeat,
  History,
  Plane,
} from 'lucide-react';
import { Destination } from '@/data/mock-data';
import CityPickerModal from '@/components/home/CityPickerModal';
import DatePickerModal from '@/components/home/DatePickerModal';
import GuestsModal from '@/components/home/GuestsModal';
import { useTheme } from '@/context/ThemeContext';

interface RecentSearchItem {
  destination: string;
  checkIn: string;
  checkOut: string;
  rooms: number;
  adults: number;
}

interface HeroSearchContainerProps {
  activeCategory: 'hotels' | 'cabs' | 'buses';
  onCategoryChange: (cat: 'hotels' | 'cabs' | 'buses') => void;
}

export default function HeroSearchContainer({
  activeCategory,
  onCategoryChange,
}: HeroSearchContainerProps) {
  const router = useRouter();
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  // Hotel Search State
  const [selectedDestination, setSelectedDestination] = useState<Destination | null>(null);
  const [checkInDate, setCheckInDate] = useState<Date>(
    () => new Date('2026-12-05T00:00:00.000Z')
  );
  const [checkOutDate, setCheckOutDate] = useState<Date>(
    () => new Date('2026-12-08T00:00:00.000Z')
  );
  const [rooms, setRooms] = useState(1);
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);

  // Cab Search State
  const [cabTripType, setCabTripType] = useState<'ONE_WAY' | 'ROUND_TRIP' | 'AIRPORT'>('ONE_WAY');
  const [cabFromCity, setCabFromCity] = useState('New Delhi');
  const [cabToCity, setCabToCity] = useState('Agra');
  const [cabAirportTerminal, setCabAirportTerminal] = useState('Terminal 3 (T3)');
  const [cabFlightNumber, setCabFlightNumber] = useState('6E 214');
  const [cabPickupTime, setCabPickupTime] = useState('07:00 AM');

  // Bus Search State
  const [busTripType, setBusTripType] = useState<'ONE_WAY' | 'ROUND_TRIP'>('ONE_WAY');
  const [busFromCity, setBusFromCity] = useState('New Delhi');
  const [busToCity, setBusToCity] = useState('Manali');
  const [busDate, setBusDate] = useState('2026-12-05');
  const [busReturnDate, setBusReturnDate] = useState('2026-12-08');

  // Recent Searches
  const [recentSearches, setRecentSearches] = useState<RecentSearchItem[]>([]);

  // Modal Controllers
  const [isCityModalOpen, setIsCityModalOpen] = useState(false);
  const [isDateModalOpen, setIsDateModalOpen] = useState(false);
  const [isGuestsModalOpen, setIsGuestsModalOpen] = useState(false);

  useEffect(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const out = new Date();
    out.setDate(out.getDate() + 4);
    setCheckInDate(tomorrow);
    setCheckOutDate(out);
    setBusDate(tomorrow.toISOString().split('T')[0]);
    setBusReturnDate(out.toISOString().split('T')[0]);

    try {
      const stored = localStorage.getItem('wanderstay_recent_searches');
      if (stored) {
        setRecentSearches(JSON.parse(stored));
      } else {
        setRecentSearches([
          { destination: 'Goa', checkIn: tomorrow.toISOString().split('T')[0], checkOut: out.toISOString().split('T')[0], rooms: 1, adults: 2 },
          { destination: 'Manali', checkIn: tomorrow.toISOString().split('T')[0], checkOut: out.toISOString().split('T')[0], rooms: 1, adults: 2 },
          { destination: 'Jaipur', checkIn: tomorrow.toISOString().split('T')[0], checkOut: out.toISOString().split('T')[0], rooms: 1, adults: 2 },
        ]);
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  const saveRecentSearch = (dest: string, inD: string, outD: string, r: number, a: number) => {
    try {
      const item: RecentSearchItem = { destination: dest, checkIn: inD, checkOut: outD, rooms: r, adults: a };
      const filtered = recentSearches.filter((x) => x.destination.toLowerCase() !== dest.toLowerCase());
      const updated = [item, ...filtered].slice(0, 3);
      setRecentSearches(updated);
      localStorage.setItem('wanderstay_recent_searches', JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }
  };

  const handleSearchHotels = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const destName = selectedDestination ? selectedDestination.name : 'Goa';
    const inStr = checkInDate.toISOString().split('T')[0];
    const outStr = checkOutDate.toISOString().split('T')[0];
    saveRecentSearch(destName, inStr, outStr, rooms, adults);
    router.push(
      `/hotels/listing?destination=${encodeURIComponent(
        destName
      )}&checkIn=${inStr}&checkOut=${outStr}&rooms=${rooms}&adults=${adults}&children=${children}`
    );
  };

  const handleSearchCabs = (e: React.FormEvent) => {
    e.preventDefault();
    let url = `/cabs/listing?tripType=${cabTripType}&from=${encodeURIComponent(
      cabFromCity
    )}&to=${encodeURIComponent(cabToCity)}&date=${checkInDate.toISOString().split('T')[0]}&time=${encodeURIComponent(
      cabPickupTime
    )}`;

    if (cabTripType === 'AIRPORT') {
      url += `&terminal=${encodeURIComponent(cabAirportTerminal)}&flight=${encodeURIComponent(
        cabFlightNumber
      )}&meetAndGreet=true`;
    }

    router.push(url);
  };

  const handleSearchBuses = (e: React.FormEvent) => {
    e.preventDefault();
    let url = `/buses?from=${encodeURIComponent(busFromCity)}&to=${encodeURIComponent(
      busToCity
    )}&date=${encodeURIComponent(busDate)}&tripType=${busTripType}`;
    if (busTripType === 'ROUND_TRIP') {
      url += `&returnDate=${encodeURIComponent(busReturnDate)}`;
    }
    router.push(url);
  };

  const swapCabCities = () => {
    setCabFromCity(cabToCity);
    setCabToCity(cabFromCity);
  };

  const swapBusCities = () => {
    setBusFromCity(busToCity);
    setBusToCity(busFromCity);
  };

  return (
    <>
      <div className="relative w-full">
        {/* Connected MMT / Goibibo Style Category Tabs */}
        <div role="tablist" aria-label="Travel booking services" className="inline-flex items-center gap-1.5 pl-2 -mb-px relative z-20">
          {[
            { id: 'hotels', label: 'Hotels & Stays', icon: Hotel },
            { id: 'cabs', label: 'Cabs', icon: Car },
            { id: 'buses', label: 'Buses', icon: Bus },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeCategory === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => onCategoryChange(tab.id as any)}
                className={`flex items-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 rounded-t-2xl text-xs sm:text-sm font-bold transition-all cursor-pointer relative ${
                  active
                    ? isDark
                      ? 'bg-[#111827] text-white border-t border-x border-white/15 shadow-xs'
                      : 'bg-white text-[#0F172A] border-t border-x border-slate-200/90 shadow-2xs after:absolute after:bottom-0 after:inset-x-4 after:h-[2.5px] after:bg-[#C25E34]'
                    : isDark
                    ? 'bg-white/10 hover:bg-white/15 text-slate-300'
                    : 'bg-white/75 hover:bg-white text-slate-600 backdrop-blur-sm'
                }`}
              >
                <Icon aria-hidden="true" className={`h-4 w-4 ${active ? 'text-[#C25E34]' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Main Floating MMT-Grade Multi-Booking Search Card */}
        <search>
          <div
            className={`relative z-10 rounded-b-2xl sm:rounded-b-3xl rounded-tr-2xl sm:rounded-tr-3xl p-4 sm:p-5 transition-all shadow-[0_20px_50px_-12px_rgba(15,23,42,0.16)] border ${
              isDark
                ? 'bg-[#111827]/95 border-white/15 text-white backdrop-blur-xl'
                : 'bg-white border-slate-200/90 text-[#0F172A]'
            }`}
          >
            {activeCategory === 'hotels' && (
              <div className="space-y-3">
                <form
                  onSubmit={handleSearchHotels}
                  className={`flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2 lg:gap-0 rounded-2xl border p-1.5 ${
                    isDark ? 'bg-white/5 border-white/10' : 'bg-slate-50/70 border-slate-200/80'
                  }`}
                >
                  {/* Destination */}
                  <button
                    type="button"
                    onClick={() => setIsCityModalOpen(true)}
                    className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-left flex-[1.4] transition-colors cursor-pointer ${
                      isDark ? 'hover:bg-white/5' : 'hover:bg-white'
                    }`}
                  >
                    <div className={`h-9 w-9 rounded-full flex items-center justify-center shrink-0 ${isDark ? 'bg-white/10 text-[#E07A4F]' : 'bg-orange-50 text-[#C25E34]'}`}>
                      <MapPin aria-hidden="true" className="h-4.5 w-4.5" />
                    </div>
                    <div className="min-w-0">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Where to
                      </span>
                      <span className="block text-sm sm:text-base font-extrabold truncate mt-0.5">
                        {selectedDestination ? selectedDestination.name : 'Goa'}
                      </span>
                      <span className="block text-[11px] text-slate-400 truncate">
                        {selectedDestination ? (selectedDestination.popularFor || 'India') : 'City, property or area'}
                      </span>
                    </div>
                  </button>

                  <div className={`hidden lg:block h-10 w-px ${isDark ? 'bg-white/10' : 'bg-slate-200'}`} />

                  {/* Check-in */}
                  <button
                    type="button"
                    onClick={() => setIsDateModalOpen(true)}
                    className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-left shrink-0 transition-colors cursor-pointer ${
                      isDark ? 'hover:bg-white/5' : 'hover:bg-white'
                    }`}
                  >
                    <Calendar aria-hidden="true" className="h-4 w-4 text-[#C25E34] shrink-0" />
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Check-in
                      </span>
                      <span className="block text-sm sm:text-base font-extrabold tabular-nums mt-0.5">
                        {checkInDate.getDate()} {checkInDate.toLocaleDateString('en-US', { month: 'short' })}
                      </span>
                      <span className="block text-[11px] text-slate-400">
                        {checkInDate.toLocaleDateString('en-US', { weekday: 'short' })}
                      </span>
                    </div>
                  </button>

                  <div className="hidden lg:flex items-center px-1">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${isDark ? 'bg-white/10 text-slate-300' : 'bg-slate-200/70 text-slate-600'}`}>
                      {Math.max(1, Math.round((checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24)))}N
                    </span>
                  </div>

                  {/* Check-out */}
                  <button
                    type="button"
                    onClick={() => setIsDateModalOpen(true)}
                    className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-left shrink-0 transition-colors cursor-pointer ${
                      isDark ? 'hover:bg-white/5' : 'hover:bg-white'
                    }`}
                  >
                    <Calendar aria-hidden="true" className="h-4 w-4 text-[#C25E34] shrink-0" />
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Check-out
                      </span>
                      <span className="block text-sm sm:text-base font-extrabold tabular-nums mt-0.5">
                        {checkOutDate.getDate()} {checkOutDate.toLocaleDateString('en-US', { month: 'short' })}
                      </span>
                      <span className="block text-[11px] text-slate-400">
                        {checkOutDate.toLocaleDateString('en-US', { weekday: 'short' })}
                      </span>
                    </div>
                  </button>

                  <div className={`hidden lg:block h-10 w-px ${isDark ? 'bg-white/10' : 'bg-slate-200'}`} />

                  {/* Guests */}
                  <button
                    type="button"
                    onClick={() => setIsGuestsModalOpen(true)}
                    className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-left shrink-0 transition-colors cursor-pointer ${
                      isDark ? 'hover:bg-white/5' : 'hover:bg-white'
                    }`}
                  >
                    <User aria-hidden="true" className="h-4 w-4 text-[#C25E34] shrink-0" />
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Guests
                      </span>
                      <span className="block text-sm sm:text-base font-extrabold tabular-nums mt-0.5">
                        {adults} Adults · {rooms} Rm
                      </span>
                      <span className="block text-[11px] text-slate-400">
                        {children > 0 ? `${children} Children` : 'Modify rooms'}
                      </span>
                    </div>
                  </button>

                  {/* Search CTA */}
                  <div className="p-1">
                    <button
                      type="submit"
                      className="btn-search-gradient w-full lg:w-auto h-12 sm:h-13 rounded-xl px-7 text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Search aria-hidden="true" className="h-4 w-4" />
                      <span>Search</span>
                    </button>
                  </div>
                </form>

                {/* Recent Searches */}
                {recentSearches.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 text-xs px-1">
                    <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                      <History aria-hidden="true" className="h-3.5 w-3.5" /> Recent:
                    </span>
                    {recentSearches.map((item, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() =>
                          router.push(
                            `/hotels/listing?destination=${encodeURIComponent(
                              item.destination
                            )}&checkIn=${item.checkIn}&checkOut=${item.checkOut}&rooms=${item.rooms}&adults=${item.adults}`
                          )
                        }
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                          isDark
                            ? 'bg-white/5 border-white/10 text-slate-300 hover:border-white/30'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-[#C25E34]/50'
                        }`}
                      >
                        {item.destination} · {item.adults} Guests
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeCategory === 'cabs' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-4 text-xs font-bold px-1">
                  {[
                    { id: 'ONE_WAY', label: 'Outstation One-Way' },
                    { id: 'ROUND_TRIP', label: 'Outstation Round-Trip' },
                    { id: 'AIRPORT', label: 'Airport Pickup & Meet', icon: Plane },
                  ].map((mode) => (
                    <label key={mode.id} className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                      <input
                        type="radio"
                        name="heroCabMode"
                        checked={cabTripType === mode.id}
                        onChange={() => setCabTripType(mode.id as any)}
                        className="accent-[#C25E34]"
                      />
                      <span>{mode.label}</span>
                    </label>
                  ))}
                </div>

                <form
                  onSubmit={handleSearchCabs}
                  className={`flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2 lg:gap-0 rounded-2xl border p-1.5 ${
                    isDark ? 'bg-white/5 border-white/10' : 'bg-slate-50/70 border-slate-200/80'
                  }`}
                >
                  {/* From */}
                  <div className={`flex-1 px-4 py-2.5 rounded-xl relative ${isDark ? 'hover:bg-white/5' : 'hover:bg-white'}`}>
                    <label htmlFor="hero-cab-from" className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      From
                    </label>
                    <input
                      id="hero-cab-from"
                      type="text"
                      required
                      value={cabFromCity}
                      onChange={(e) => setCabFromCity(e.target.value)}
                      placeholder="New Delhi"
                      className="w-full text-sm sm:text-base font-extrabold bg-transparent focus:outline-none mt-0.5"
                    />
                    <button
                      type="button"
                      onClick={swapCabCities}
                      aria-label="Swap pickup and drop cities"
                      className={`hidden lg:flex absolute -right-3.5 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full border shadow-sm items-center justify-center cursor-pointer ${
                        isDark ? 'bg-[#1E293B] border-white/20 text-white' : 'bg-white border-slate-300 text-slate-600 hover:text-[#C25E34]'
                      }`}
                    >
                      <ArrowRightLeft aria-hidden="true" className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className={`hidden lg:block h-10 w-px ${isDark ? 'bg-white/10' : 'bg-slate-200'}`} />

                  {/* To */}
                  <div className={`flex-1 px-4 py-2.5 rounded-xl ${isDark ? 'hover:bg-white/5' : 'hover:bg-white'}`}>
                    <label htmlFor="hero-cab-to" className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      To
                    </label>
                    <input
                      id="hero-cab-to"
                      type="text"
                      required
                      value={cabToCity}
                      onChange={(e) => setCabToCity(e.target.value)}
                      placeholder="Agra"
                      className="w-full text-sm sm:text-base font-extrabold bg-transparent focus:outline-none mt-0.5"
                    />
                  </div>

                  <div className={`hidden lg:block h-10 w-px ${isDark ? 'bg-white/10' : 'bg-slate-200'}`} />

                  {/* Pickup Date */}
                  <button
                    type="button"
                    onClick={() => setIsDateModalOpen(true)}
                    className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-left shrink-0 cursor-pointer ${isDark ? 'hover:bg-white/5' : 'hover:bg-white'}`}
                  >
                    <Calendar aria-hidden="true" className="h-4 w-4 text-[#C25E34]" />
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Pickup Date
                      </span>
                      <span className="block text-sm sm:text-base font-extrabold tabular-nums mt-0.5">
                        {checkInDate.getDate()} {checkInDate.toLocaleDateString('en-US', { month: 'short' })}
                      </span>
                    </div>
                  </button>

                  <div className={`hidden lg:block h-10 w-px ${isDark ? 'bg-white/10' : 'bg-slate-200'}`} />

                  {/* Time */}
                  <div className={`px-4 py-2.5 rounded-xl shrink-0 ${isDark ? 'hover:bg-white/5' : 'hover:bg-white'}`}>
                    <label htmlFor="hero-cab-time" className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Pickup Time
                    </label>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <Clock aria-hidden="true" className="h-3.5 w-3.5 text-[#C25E34]" />
                      <select
                        id="hero-cab-time"
                        value={cabPickupTime}
                        onChange={(e) => setCabPickupTime(e.target.value)}
                        className="text-sm sm:text-base font-extrabold bg-transparent focus:outline-none cursor-pointer tabular-nums"
                      >
                        {[
                          '06:00 AM',
                          '07:00 AM',
                          '08:00 AM',
                          '09:00 AM',
                          '10:30 AM',
                          '12:00 PM',
                          '02:00 PM',
                          '04:30 PM',
                          '06:00 PM',
                          '08:00 PM',
                        ].map((time) => (
                          <option key={time} value={time} className="text-slate-900 bg-white">
                            {time}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="p-1">
                    <button
                      type="submit"
                      className="btn-search-gradient w-full lg:w-auto h-12 sm:h-13 rounded-xl px-7 text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Search aria-hidden="true" className="h-4 w-4" />
                      <span>Search Cabs</span>
                    </button>
                  </div>
                </form>

                {cabTripType === 'AIRPORT' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div className={`px-3.5 py-2 rounded-xl border ${isDark ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                      <label htmlFor="hero-airport-terminal" className="block text-[10px] font-bold uppercase text-slate-400">
                        Arrival Terminal
                      </label>
                      <input
                        id="hero-airport-terminal"
                        type="text"
                        value={cabAirportTerminal}
                        onChange={(e) => setCabAirportTerminal(e.target.value)}
                        className="w-full text-xs font-bold bg-transparent focus:outline-none"
                      />
                    </div>
                    <div className={`px-3.5 py-2 rounded-xl border ${isDark ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                      <label htmlFor="hero-flight-no" className="block text-[10px] font-bold uppercase text-slate-400">
                        Flight Number
                      </label>
                      <input
                        id="hero-flight-no"
                        type="text"
                        value={cabFlightNumber}
                        onChange={(e) => setCabFlightNumber(e.target.value)}
                        className="w-full text-xs font-bold bg-transparent focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 text-xs px-1">
                  <span className="text-[11px] font-semibold text-slate-400">Popular corridors:</span>
                  {[
                    ['New Delhi', 'Agra'],
                    ['Mumbai', 'Pune'],
                    ['Bengaluru', 'Mysuru'],
                    ['Jaipur', 'Udaipur'],
                  ].map(([f, t]) => (
                    <button
                      key={`${f}-${t}`}
                      type="button"
                      onClick={() => {
                        setCabFromCity(f);
                        setCabToCity(t);
                      }}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                        isDark
                          ? 'bg-white/5 border-white/10 text-slate-300 hover:border-white/30'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-[#C25E34]/50'
                      }`}
                    >
                      {f} → {t}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {activeCategory === 'buses' && (
              <div className="space-y-3">
                <div className="flex items-center gap-5 text-xs font-bold px-1">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                    <input
                      type="radio"
                      name="heroBusTripType"
                      checked={busTripType === 'ONE_WAY'}
                      onChange={() => setBusTripType('ONE_WAY')}
                      className="accent-[#C25E34]"
                    />
                    <span>One Way</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                    <input
                      type="radio"
                      name="heroBusTripType"
                      checked={busTripType === 'ROUND_TRIP'}
                      onChange={() => setBusTripType('ROUND_TRIP')}
                      className="accent-[#C25E34]"
                    />
                    <span className="inline-flex items-center gap-1.5">
                      <span>Round Trip</span>
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase bg-emerald-600 text-white">
                        Save 10% Return
                      </span>
                    </span>
                  </label>
                </div>

                <form
                  onSubmit={handleSearchBuses}
                  className={`flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2 lg:gap-0 rounded-2xl border p-1.5 ${
                    isDark ? 'bg-white/5 border-white/10' : 'bg-slate-50/70 border-slate-200/80'
                  }`}
                >
                  {/* From */}
                  <div className={`flex-1 px-4 py-2.5 rounded-xl relative ${isDark ? 'hover:bg-white/5' : 'hover:bg-white'}`}>
                    <label htmlFor="hero-bus-from" className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      From City
                    </label>
                    <input
                      id="hero-bus-from"
                      type="text"
                      required
                      value={busFromCity}
                      onChange={(e) => setBusFromCity(e.target.value)}
                      placeholder="New Delhi"
                      className="w-full text-sm sm:text-base font-extrabold bg-transparent focus:outline-none mt-0.5"
                    />
                    <button
                      type="button"
                      onClick={swapBusCities}
                      aria-label="Swap bus origin and destination"
                      className={`hidden lg:flex absolute -right-3.5 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full border shadow-sm items-center justify-center cursor-pointer ${
                        isDark ? 'bg-[#1E293B] border-white/20 text-white' : 'bg-white border-slate-300 text-slate-600 hover:text-[#C25E34]'
                      }`}
                    >
                      <ArrowRightLeft aria-hidden="true" className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className={`hidden lg:block h-10 w-px ${isDark ? 'bg-white/10' : 'bg-slate-200'}`} />

                  {/* To */}
                  <div className={`flex-1 px-4 py-2.5 rounded-xl ${isDark ? 'hover:bg-white/5' : 'hover:bg-white'}`}>
                    <label htmlFor="hero-bus-to" className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      To City
                    </label>
                    <input
                      id="hero-bus-to"
                      type="text"
                      required
                      value={busToCity}
                      onChange={(e) => setBusToCity(e.target.value)}
                      placeholder="Manali"
                      className="w-full text-sm sm:text-base font-extrabold bg-transparent focus:outline-none mt-0.5"
                    />
                  </div>

                  <div className={`hidden lg:block h-10 w-px ${isDark ? 'bg-white/10' : 'bg-slate-200'}`} />

                  {/* Departure */}
                  <div className={`px-4 py-2.5 rounded-xl shrink-0 ${isDark ? 'hover:bg-white/5' : 'hover:bg-white'}`}>
                    <label htmlFor="hero-bus-date" className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Departure
                    </label>
                    <input
                      id="hero-bus-date"
                      type="date"
                      required
                      value={busDate}
                      onChange={(e) => setBusDate(e.target.value)}
                      className="text-sm font-extrabold bg-transparent focus:outline-none tabular-nums mt-0.5"
                    />
                  </div>

                  {/* Return */}
                  {busTripType === 'ROUND_TRIP' && (
                    <>
                      <div className={`hidden lg:block h-10 w-px ${isDark ? 'bg-white/10' : 'bg-slate-200'}`} />
                      <div className="px-4 py-2.5 rounded-xl shrink-0 bg-emerald-50/60 dark:bg-emerald-950/30">
                        <label htmlFor="hero-bus-return" className="block text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                          <Repeat aria-hidden="true" className="w-3 h-3" /> Return
                        </label>
                        <input
                          id="hero-bus-return"
                          type="date"
                          required
                          value={busReturnDate}
                          onChange={(e) => setBusReturnDate(e.target.value)}
                          className="text-sm font-extrabold bg-transparent focus:outline-none tabular-nums text-emerald-950 dark:text-emerald-200 mt-0.5"
                        />
                      </div>
                    </>
                  )}

                  <div className="p-1">
                    <button
                      type="submit"
                      className="btn-search-gradient w-full lg:w-auto h-12 sm:h-13 rounded-xl px-7 text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Search aria-hidden="true" className="h-4 w-4" />
                      <span>Find Buses</span>
                    </button>
                  </div>
                </form>

                <div className="flex flex-wrap items-center gap-2 text-xs px-1">
                  <span className="text-[11px] font-semibold text-slate-400">Trending routes:</span>
                  {[
                    ['New Delhi', 'Manali'],
                    ['Mumbai', 'Goa'],
                    ['Bengaluru', 'Hyderabad'],
                    ['New Delhi', 'Jaipur'],
                  ].map(([f, t]) => (
                    <button
                      key={`${f}-${t}`}
                      type="button"
                      onClick={() => {
                        setBusFromCity(f);
                        setBusToCity(t);
                      }}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                        isDark
                          ? 'bg-white/5 border-white/10 text-slate-300 hover:border-white/30'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-[#C25E34]/50'
                      }`}
                    >
                      {f} → {t}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </search>
      </div>

      {/* Modals */}
      <CityPickerModal
        isOpen={isCityModalOpen}
        onClose={() => setIsCityModalOpen(false)}
        onSelect={(dest) => setSelectedDestination(dest)}
        currentCity={selectedDestination ? selectedDestination.name : ''}
      />

      <DatePickerModal
        isOpen={isDateModalOpen}
        onClose={() => setIsDateModalOpen(false)}
        checkInDate={checkInDate}
        checkOutDate={checkOutDate}
        onSelectDates={(inDate, outDate) => {
          setCheckInDate(inDate);
          setCheckOutDate(outDate);
        }}
      />

      <GuestsModal
        isOpen={isGuestsModalOpen}
        onClose={() => setIsGuestsModalOpen(false)}
        rooms={rooms}
        adults={adults}
        childrenCount={children}
        onApply={(r, a, c) => {
          setRooms(r);
          setAdults(a);
          setChildren(c);
        }}
      />
    </>
  );
}
