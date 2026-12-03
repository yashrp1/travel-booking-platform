'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { useTheme } from '@/context/ThemeContext';
import { apiClient } from '@/lib/api-client';
import {
  Bus,
  Search,
  Calendar,
  MapPin,
  Star,
  CheckCircle2,
  Navigation,
  ArrowRight,
  ArrowLeftRight,
  X,
  Ticket,
  ChevronRight,
  SlidersHorizontal,
  Printer,
  Sparkles,
  Check,
  Armchair,
  Bed,
  UserCheck,
  Repeat,
  Loader2,
  Sun,
  Sunset,
  Moon,
  Sunrise,
} from 'lucide-react';
import { getSavedTravelers, saveTraveler, SavedTraveler } from '@/lib/saved-travelers';

interface PassengerDetail {
  seatNo: string;
  name: string;
  age: string;
  gender: 'M' | 'F';
}

function BusesContent() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const searchParams = useSearchParams();

  const initialFrom = searchParams.get('from') || 'New Delhi';
  const initialTo = searchParams.get('to') || 'Manali';
  const initialDate = searchParams.get('date') || '2026-12-05';
  const initialTripType = searchParams.get('tripType') === 'ROUND_TRIP' ? 'ROUND_TRIP' : 'ONE_WAY';
  const initialReturnDate = searchParams.get('returnDate') || '2026-12-08';

  // Search States
  const [fromCity, setFromCity] = useState(initialFrom);
  const [toCity, setToCity] = useState(initialTo);
  const [travelDate, setTravelDate] = useState(initialDate);
  const [tripType, setTripType] = useState<'ONE_WAY' | 'ROUND_TRIP'>(initialTripType);
  const [returnDate, setReturnDate] = useState(initialReturnDate);
  const [savedTravelersList, setSavedTravelersList] = useState<SavedTraveler[]>([]);
  const [saveToProfile, setSaveToProfile] = useState(true);
  const [loading, setLoading] = useState(true);
  const [siteConfig, setSiteConfig] = useState<any>(null);

  useEffect(() => {
    apiClient.getPublicSiteConfig().then((cfg) => {
      setSiteConfig(cfg);
      if (cfg?.enableRoundTripBuses === false) setTripType('ONE_WAY');
    }).catch(() => {});
  }, []);

  useEffect(() => {
    const pFrom = searchParams.get('from');
    const pTo = searchParams.get('to');
    const pDate = searchParams.get('date');
    const pTrip = searchParams.get('tripType');
    const pReturn = searchParams.get('returnDate');

    const effectiveFrom = pFrom || 'New Delhi';
    const effectiveTo = pTo || 'Manali';
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const effectiveDate = pDate || tomorrow.toISOString().split('T')[0];

    const ret = new Date();
    ret.setDate(ret.getDate() + 4);
    const effectiveReturn = pReturn || ret.toISOString().split('T')[0];

    setFromCity(effectiveFrom);
    setToCity(effectiveTo);
    setTravelDate(effectiveDate);
    setTripType(pTrip === 'ROUND_TRIP' ? 'ROUND_TRIP' : 'ONE_WAY');
    setReturnDate(effectiveReturn);
    setSavedTravelersList(getSavedTravelers());

    setLoading(true);
    Promise.all([
      apiClient.searchBuses({ fromCity: effectiveFrom, toCity: effectiveTo, travelDate: effectiveDate }),
      apiClient.getPopularBusRoutes(),
    ])
      .then(([busData, routesData]) => {
        setBuses(busData && busData.buses ? busData.buses : []);
        setPopularRoutes(routesData && Array.isArray(routesData) ? routesData : []);
      })
      .finally(() => setLoading(false));
  }, [searchParams]);

  // Filter States
  const [busTypeFilter, setBusTypeFilter] = useState('ALL');
  const [timeFilter, setTimeFilter] = useState('ALL');
  const [maxFare, setMaxFare] = useState<number>(5000);
  const [sortBy, setSortBy] = useState<'PRICE_ASC' | 'PRICE_DESC' | 'RATING'>('PRICE_ASC');

  // Data States
  const [buses, setBuses] = useState<any[]>([]);
  const [popularRoutes, setPopularRoutes] = useState<any[]>([]);

  // Seat Selection & Booking State
  const [selectedBus, setSelectedBus] = useState<any | null>(null);
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [activeDeck, setActiveDeck] = useState<'LOWER' | 'UPPER'>('LOWER');
  const [selectedBoardingPoint, setSelectedBoardingPoint] = useState<string>('');
  const [selectedDroppingPoint, setSelectedDroppingPoint] = useState<string>('');

  // Per-seat passenger details
  const [passengers, setPassengers] = useState<PassengerDetail[]>([]);
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<any | null>(null);

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setLoading(true);
    try {
      const res = await apiClient.searchBuses({
        fromCity,
        toCity,
        travelDate,
        busType: busTypeFilter !== 'ALL' ? busTypeFilter : undefined,
      });
      setBuses(res && res.buses ? res.buses : []);
    } catch (err) {
      console.error('Error searching buses:', err);
      setBuses([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSwapCities = () => {
    setFromCity(toCity);
    setToCity(fromCity);
  };

  const handleSelectRoute = (from: string, to: string) => {
    setFromCity(from);
    setToCity(to);
    setLoading(true);
    apiClient
      .searchBuses({ fromCity: from, toCity: to, travelDate })
      .then((res) => {
        setBuses(res && res.buses ? res.buses : []);
      })
      .finally(() => setLoading(false));
  };

  const handleOpenSeatPicker = (bus: any) => {
    setSelectedBus(bus);
    setSelectedSeats([]);
    setPassengers([]);
    setSelectedBoardingPoint(bus.boardingPoints?.[0] || `${bus.fromCity} Main Hub`);
    setSelectedDroppingPoint(bus.droppingPoints?.[0] || `${bus.toCity} Central Depot`);
  };

  const toggleSeat = (seatNumber: string, isBooked: boolean) => {
    if (isBooked) return;
    if (selectedSeats.includes(seatNumber)) {
      const updated = selectedSeats.filter((s) => s !== seatNumber);
      setSelectedSeats(updated);
      setPassengers(passengers.filter((p) => p.seatNo !== seatNumber));
    } else {
      if (selectedSeats.length >= 6) {
        alert('You can reserve a maximum of 6 berths per booking.');
        return;
      }
      const updated = [...selectedSeats, seatNumber];
      setSelectedSeats(updated);
      setPassengers([...passengers, { seatNo: seatNumber, name: '', age: '', gender: 'M' }]);
    }
  };

  const updatePassengerField = (seatNo: string, field: keyof PassengerDetail, value: any) => {
    setPassengers(passengers.map((p) => (p.seatNo === seatNo ? { ...p, [field]: value } : p)));
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedSeats.length === 0) {
      alert('Please select at least 1 berth to proceed.');
      return;
    }
    const missingName = passengers.find((p) => !p.name.trim());
    if (missingName) {
      alert(`Please enter the passenger name for Berth ${missingName.seatNo}.`);
      return;
    }

    setBookingLoading(true);
    try {
      const isRoundTrip = tripType === 'ROUND_TRIP';
      const singleFare = selectedSeats.length * selectedBus.fare;
      const totalFare = isRoundTrip ? Math.round(singleFare * 1.9) : singleFare;

      const res = await apiClient.initiateBusBooking({
        busId: selectedBus.id,
        operatorName: selectedBus.operatorName,
        busType: selectedBus.busType,
        fromCity: selectedBus.fromCity,
        toCity: selectedBus.toCity,
        departureTime: selectedBus.departureTime,
        arrivalTime: selectedBus.arrivalTime,
        travelDate,
        tripType,
        returnDate: isRoundTrip ? returnDate : undefined,
        boardingPoint: selectedBoardingPoint,
        droppingPoint: selectedDroppingPoint,
        seatNumbers: selectedSeats,
        passengerName: passengers.map((p) => `${p.name} (${p.seatNo})`).join(', '),
        passengerPhone: contactPhone,
        passengerEmail: contactEmail,
        totalFare,
      });

      if (res && res.bookingReference) {
        await apiClient.verifyPayment({
          bookingReference: res.bookingReference,
          razorpayOrderId: res.razorpayOrderId || `order_bus_${Date.now()}`,
          razorpayPaymentId: `pay_bus_${Date.now()}`,
          razorpaySignature: 'sandbox_verified',
        });

        if (saveToProfile) {
          passengers.forEach((p) => {
            if (p.name.trim()) {
              const parts = p.name.trim().split(' ');
              saveTraveler({
                firstName: parts[0] || 'Traveler',
                lastName: parts.slice(1).join(' ') || 'Guest',
                age: p.age,
                gender: p.gender,
                phone: contactPhone,
                email: contactEmail,
              });
            }
          });
          setSavedTravelersList(getSavedTravelers());
        }

        setConfirmedBooking({
          ...res,
          tripType,
          returnDate: isRoundTrip ? returnDate : res.returnDate,
          returnPnr: res.returnPnr || undefined,
          passengers,
          contactEmail,
          contactPhone,
          totalPayable: res.totalPayable || totalFare,
        });
        setSelectedBus(null);
        // Refresh seat map availability from PostgreSQL
        handleSearch();
      }
    } catch (err: any) {
      alert('Booking failed: ' + (err.message || 'Please try again'));
    } finally {
      setBookingLoading(false);
    }
  };

  // Filter & Sort Logic
  const filteredBuses = buses
    .filter((bus) => {
      if (Number(bus.fare) > maxFare) return false;

      if (busTypeFilter !== 'ALL') {
        const typeLower = (bus.busType || '').toLowerCase();
        if (busTypeFilter === 'Sleeper' && !typeLower.includes('sleeper')) return false;
        if (busTypeFilter === 'Volvo' && !typeLower.includes('volvo')) return false;
        if (busTypeFilter === 'Scania' && !typeLower.includes('scania')) return false;
        if (busTypeFilter === 'BharatBenz' && !typeLower.includes('bharatbenz')) return false;
      }

      if (timeFilter !== 'ALL') {
        const dep = bus.departureTime || '';
        const isPM = dep.toUpperCase().includes('PM');
        let hour = parseInt(dep.split(':')[0], 10) || 0;
        if (isPM && hour < 12) hour += 12;
        if (!isPM && hour === 12) hour = 0;

        if (timeFilter === 'MORNING' && (hour < 6 || hour >= 12)) return false;
        if (timeFilter === 'AFTERNOON' && (hour < 12 || hour >= 18)) return false;
        if (timeFilter === 'EVENING' && (hour < 18 || hour >= 23)) return false;
        if (timeFilter === 'NIGHT' && hour >= 6 && hour < 23) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'PRICE_ASC') return Number(a.fare) - Number(b.fare);
      if (sortBy === 'PRICE_DESC') return Number(b.fare) - Number(a.fare);
      if (sortBy === 'RATING') return Number(b.rating || 0) - Number(a.rating || 0);
      return 0;
    });

  const resetFilters = () => {
    setBusTypeFilter('ALL');
    setTimeFilter('ALL');
    setMaxFare(5000);
  };

  return (
    <div
      className={`min-h-screen flex flex-col justify-between transition-colors duration-200 ${
        isDark ? 'bg-[#0B0F19] text-white' : 'bg-[#F8FAFC] text-[#0F172A]'
      }`}
    >
      <Header activeTab="buses" />

      <main className="flex-1 pb-16">
        {/* =========================================================================
            1. CLEAN LIGHT/DARK ADAPTIVE BUS SEARCH HEADER
           ========================================================================= */}
        <section className="relative overflow-hidden pt-7 pb-8 bg-[#1E1917] text-white border-b border-[#3A2D28]">
          <div className="absolute inset-0 pointer-events-none">
            <img
              src={siteConfig?.busesHeroImageUrl || '/images/hero-mountains.jpg'}
              alt=""
              aria-hidden="true"
              className="h-full w-full object-cover object-[75%_35%] opacity-45"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#1A1311]/92 via-[#2B1C16]/82 to-[#192230]/75" />
          </div>

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-5">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-white/10 backdrop-blur-md border border-white/20 text-orange-200 mb-2.5">
                  <Bus aria-hidden="true" className="w-3.5 h-3.5 text-[#E07A4F]" />
                  <span>Intercity Smart Bus Network</span>
                </div>
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-editorial-serif font-bold tracking-tight text-white">
                  Book Luxury Intercity Buses across India
                </h1>
                <p className="mt-1.5 text-xs sm:text-sm text-stone-200/90 max-w-2xl leading-relaxed">
                  Travel comfortably with top sleeper &amp; Volvo coaches. Zero cancellation shield, live tracking, and instant M-Tickets.
                </p>
              </div>
            </div>

            {/* ENTERPRISE SEARCH CARD */}
            <search>
              <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#111827] text-[#0F172A] dark:text-white shadow-xl border border-slate-200/90 dark:border-white/15">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-5">
                    <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold text-slate-800 select-none">
                      <input
                        type="radio"
                        name="busTripType"
                        checked={tripType === 'ONE_WAY'}
                        onChange={() => setTripType('ONE_WAY')}
                        className="accent-[#C25E34]"
                      />
                      <span>One Way</span>
                    </label>

                    {siteConfig?.enableRoundTripBuses !== false && (
                      <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold text-slate-800 select-none">
                        <input
                          type="radio"
                          name="busTripType"
                          checked={tripType === 'ROUND_TRIP'}
                          onChange={() => setTripType('ROUND_TRIP')}
                          className="accent-[#C25E34]"
                        />
                        <span className="flex items-center gap-1.5">
                          <span>Round Trip</span>
                          <span className="bg-emerald-600 text-white text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full">
                            Save 10% Return
                          </span>
                        </span>
                      </label>
                    )}
                  </div>

                  <span className="text-[11px] font-semibold text-slate-500 hidden sm:inline">
                    Zero convenience fee • Instant PNR generation
                  </span>
                </div>

                <form onSubmit={handleSearch} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-stretch">
                  {/* FROM */}
                  <div className={`${tripType === 'ROUND_TRIP' ? 'lg:col-span-3' : 'lg:col-span-4'} p-3 rounded-xl bg-slate-50 border border-slate-200 hover:border-[#C25E34] transition-all relative`}>
                    <label htmlFor="bus-from" className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-0.5 flex items-center gap-1.5">
                      <MapPin aria-hidden="true" className="w-3.5 h-3.5 text-[#C25E34]" /> From City
                    </label>
                    <input
                      id="bus-from"
                      type="text"
                      required
                      value={fromCity}
                      onChange={(e) => setFromCity(e.target.value)}
                      placeholder="Origin (e.g. New Delhi)"
                      className="w-full bg-transparent font-extrabold text-sm text-[#0F172A] focus:outline-none placeholder:text-slate-400"
                    />
                    <button
                      type="button"
                      onClick={handleSwapCities}
                      aria-label="Swap Origin and Destination"
                      className="hidden lg:flex absolute -right-3.5 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-white border border-slate-300 shadow-sm items-center justify-center text-slate-600 hover:text-[#C25E34] hover:border-[#C25E34] transition-all cursor-pointer"
                    >
                      <ArrowLeftRight aria-hidden="true" className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* TO */}
                  <div className={`${tripType === 'ROUND_TRIP' ? 'lg:col-span-3' : 'lg:col-span-4'} p-3 rounded-xl bg-slate-50 border border-slate-200 hover:border-[#C25E34] transition-all`}>
                    <label htmlFor="bus-to" className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-0.5 flex items-center gap-1.5">
                      <Navigation aria-hidden="true" className="w-3.5 h-3.5 text-[#C25E34]" /> To Destination
                    </label>
                    <input
                      id="bus-to"
                      type="text"
                      required
                      value={toCity}
                      onChange={(e) => setToCity(e.target.value)}
                      placeholder="Destination (e.g. Manali)"
                      className="w-full bg-transparent font-extrabold text-sm text-[#0F172A] focus:outline-none placeholder:text-slate-400"
                    />
                  </div>

                  {/* DEPARTURE DATE */}
                  <div className="lg:col-span-2 p-3 rounded-xl bg-slate-50 border border-slate-200 hover:border-[#C25E34] transition-all">
                    <label htmlFor="bus-dep-date" className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-0.5 flex items-center gap-1.5">
                      <Calendar aria-hidden="true" className="w-3.5 h-3.5 text-[#C25E34]" /> Departure
                    </label>
                    <input
                      id="bus-dep-date"
                      type="date"
                      required
                      value={travelDate}
                      onChange={(e) => setTravelDate(e.target.value)}
                      className="w-full bg-transparent font-extrabold text-xs sm:text-sm text-[#0F172A] focus:outline-none tabular-nums"
                    />
                  </div>

                  {/* RETURN DATE */}
                  {tripType === 'ROUND_TRIP' && (
                    <div className="lg:col-span-2 p-3 rounded-xl bg-emerald-50/70 border border-emerald-300 hover:border-emerald-500 transition-all">
                      <label htmlFor="bus-ret-date" className="block text-[10px] font-bold uppercase tracking-wider text-emerald-800 mb-0.5 flex items-center gap-1.5">
                        <Repeat aria-hidden="true" className="w-3.5 h-3.5 text-emerald-600" /> Return Date
                      </label>
                      <input
                        id="bus-ret-date"
                        type="date"
                        required
                        value={returnDate}
                        onChange={(e) => setReturnDate(e.target.value)}
                        className="w-full bg-transparent font-extrabold text-xs sm:text-sm text-emerald-950 focus:outline-none tabular-nums"
                      />
                    </div>
                  )}

                  {/* SUBMIT */}
                  <div className="lg:col-span-2">
                    <button
                      type="submit"
                      disabled={loading}
                      className="btn-search-gradient w-full h-full min-h-12 rounded-xl text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Search aria-hidden="true" className="w-4 h-4" />
                      <span>{loading ? 'Searching...' : 'Find Buses'}</span>
                    </button>
                  </div>
                </form>
              </div>
            </search>

            {/* POPULAR CORRIDORS QUICK-CHIPS (Frosted glass over scenic backdrop) */}
            {popularRoutes.length > 0 && (
              <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-stone-300 mr-1 flex items-center gap-1 shrink-0">
                  <Sparkles aria-hidden="true" className="w-3 h-3 text-[#E07A4F]" /> Popular Corridors:
                </span>
                {popularRoutes.slice(0, 5).map((r, idx) => {
                  const origin = r.fromCity || r.from || 'Delhi';
                  const dest = r.toCity || r.to || 'Manali';
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectRoute(origin, dest)}
                      className="group px-3 py-1.5 rounded-lg bg-white/15 backdrop-blur-md hover:bg-[#C25E34] text-white text-xs font-semibold transition-all border border-white/25 hover:border-[#C25E34] cursor-pointer flex items-center gap-1.5 shrink-0"
                    >
                      <span>{origin}</span>
                      <ArrowRight aria-hidden="true" className="w-3 h-3 opacity-80" />
                      <span>{dest}</span>
                      <span className="text-[10px] text-amber-300 group-hover:text-orange-100 font-bold ml-1 tabular-nums">
                        ₹{r.startingFare}+
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* =========================================================================
            2. ENTERPRISE TWO-COLUMN RESULTS WORKSPACE
           ========================================================================= */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
          <div className="flex flex-col lg:flex-row gap-6 items-start">
            {/* LEFT STICKY FILTER SIDEBAR */}
            <aside className="w-full lg:w-72 shrink-0 lg:sticky lg:top-22">
              <div
                className={`rounded-2xl p-5 border shadow-xs space-y-5 ${
                  isDark ? 'bg-[#111827] border-white/10 text-white' : 'bg-white border-slate-200 text-[#0F172A]'
                }`}
              >
                <div className="flex items-center justify-between border-b border-slate-200/70 dark:border-white/10 pb-3">
                  <div className="flex items-center gap-2 font-extrabold text-sm">
                    <SlidersHorizontal aria-hidden="true" className="w-4 h-4 text-[#C25E34]" />
                    <span>Coach Filters</span>
                  </div>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-xs font-bold text-[#C25E34] hover:underline cursor-pointer"
                  >
                    Reset All
                  </button>
                </div>

                {/* Bus Class */}
                <fieldset className="space-y-2">
                  <legend className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                    Coach Class
                  </legend>
                  <div className="space-y-1.5 text-xs font-semibold">
                    {[
                      { id: 'ALL', label: 'All Coach Classes' },
                      { id: 'Sleeper', label: 'AC Sleeper (2+1)' },
                      { id: 'Volvo', label: 'Volvo Multi-Axle' },
                      { id: 'Scania', label: 'Scania Metrolink' },
                      { id: 'BharatBenz', label: 'BharatBenz Glider' },
                    ].map((cls) => (
                      <label key={cls.id} className="flex items-center gap-2.5 cursor-pointer py-1">
                        <input
                          type="radio"
                          name="sidebarBusType"
                          checked={busTypeFilter === cls.id}
                          onChange={() => setBusTypeFilter(cls.id)}
                          className="accent-[#C25E34]"
                        />
                        <span>{cls.label}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                {/* Departure Window 2x2 Grid (No wrapping orphan pills!) */}
                <div className="border-t border-slate-200/70 dark:border-white/10 pt-4">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-2.5">
                    Departure Window
                  </span>
                  <div className="grid grid-cols-2 gap-2 text-[11px] font-bold">
                    {[
                      { id: 'MORNING', label: 'Morning', sub: '6AM–12PM', icon: Sunrise },
                      { id: 'AFTERNOON', label: 'Afternoon', sub: '12PM–6PM', icon: Sun },
                      { id: 'EVENING', label: 'Evening', sub: '6PM–11PM', icon: Sunset },
                      { id: 'NIGHT', label: 'Night', sub: '11PM–6AM', icon: Moon },
                    ].map((slot) => {
                      const Icon = slot.icon;
                      const active = timeFilter === slot.id;
                      return (
                        <button
                          key={slot.id}
                          type="button"
                          onClick={() => setTimeFilter(active ? 'ALL' : slot.id)}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            active
                              ? 'bg-[#0F172A] dark:bg-[#C25E34] text-white border-transparent shadow-xs'
                              : isDark
                              ? 'bg-white/5 border-white/10 text-slate-300 hover:border-white/25'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          <Icon aria-hidden="true" className={`w-3.5 h-3.5 mb-1 ${active ? 'text-[#E07A4F] dark:text-white' : 'text-slate-400'}`} />
                          <span className="block">{slot.label}</span>
                          <span className={`block text-[10px] font-normal tabular-nums ${active ? 'text-slate-300 dark:text-white/80' : 'text-slate-400'}`}>
                            {slot.sub}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Max Ticket Fare Slider */}
                <div className="border-t border-slate-200/70 dark:border-white/10 pt-4">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <label htmlFor="bus-max-fare" className="font-bold">
                      Max Ticket Fare
                    </label>
                    <span className="font-extrabold text-[#C25E34] tabular-nums">
                      ₹{maxFare.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <input
                    id="bus-max-fare"
                    type="range"
                    min={500}
                    max={5000}
                    step={100}
                    value={maxFare}
                    onChange={(e) => setMaxFare(Number(e.target.value))}
                    className="w-full accent-[#C25E34] cursor-pointer"
                  />
                </div>
              </div>
            </aside>

            {/* RIGHT RESULTS FEED */}
            <div className="flex-1 w-full space-y-4">
              {/* Results Header & Sort Bar */}
              <div
                className={`rounded-2xl px-5 py-4 border shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isDark ? 'bg-[#111827] border-white/10' : 'bg-white border-slate-200'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h2 className="text-lg sm:text-xl font-extrabold tracking-tight">
                      {fromCity} ➔ {toCity}
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-md bg-[#C25E34]/10 text-[#C25E34] font-extrabold text-xs tabular-nums">
                      {filteredBuses.length} Coaches
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    Departure: {travelDate}
                    {tripType === 'ROUND_TRIP' ? ` · Return: ${returnDate} (10% Off)` : ''} · Instant M-Ticket confirmation
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  <label htmlFor="bus-sort" className="text-xs font-bold text-slate-500 dark:text-slate-400">
                    Sort by:
                  </label>
                  <select
                    id="bus-sort"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className={`px-3 py-2 rounded-xl border text-xs font-bold focus:outline-none cursor-pointer ${
                      isDark
                        ? 'bg-white/5 border-white/15 text-white'
                        : 'bg-slate-50 border-slate-200 text-[#0F172A]'
                    }`}
                  >
                    <option value="PRICE_ASC" className="text-slate-900 bg-white">Fare: Lowest First</option>
                    <option value="PRICE_DESC" className="text-slate-900 bg-white">Fare: Highest First</option>
                    <option value="RATING" className="text-slate-900 bg-white">Operator Rating (Top Rated)</option>
                  </select>
                </div>
              </div>

              {/* Bus Results or Loading / Empty States */}
              {loading ? (
                <div
                  className={`rounded-2xl border p-14 text-center ${
                    isDark ? 'bg-[#111827] border-white/10' : 'bg-white border-slate-200'
                  }`}
                >
                  <Loader2 className="w-8 h-8 animate-spin text-[#C25E34] mx-auto mb-3" />
                  <p className="text-sm font-bold">Fetching live intercity coach schedules...</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Checking seat availability on {fromCity} ➔ {toCity}
                  </p>
                </div>
              ) : filteredBuses.length === 0 ? (
                <div
                  className={`rounded-2xl border p-10 text-center space-y-4 ${
                    isDark ? 'bg-[#111827] border-white/10' : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-white/5 text-slate-400 flex items-center justify-center mx-auto">
                    <Bus className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold">
                      No departures available for {fromCity} ➔ {toCity}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
                      Try resetting active filters or switching to one of the active highway corridors below.
                    </p>
                  </div>

                  <div className="flex flex-wrap justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="px-4 py-2 rounded-xl border border-slate-300 dark:border-white/20 text-xs font-bold hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
                    >
                      Reset Filters
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectRoute('New Delhi', 'Manali')}
                      className="px-4 py-2 rounded-xl bg-[#C25E34] text-white text-xs font-bold shadow-sm cursor-pointer hover:bg-[#A84A24]"
                    >
                      New Delhi ➔ Manali
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectRoute('Mumbai', 'Goa')}
                      className="px-4 py-2 rounded-xl bg-[#0F172A] dark:bg-white/10 text-white text-xs font-bold cursor-pointer hover:opacity-90"
                    >
                      Mumbai ➔ Goa
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredBuses.map((bus) => (
                    <article
                      key={bus.id}
                      className={`rounded-2xl border p-5 sm:p-6 shadow-xs hover:shadow-md transition-all ${
                        isDark ? 'bg-[#111827] border-white/10 hover:border-white/20' : 'bg-white border-slate-200/90 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1.5">
                            <h3 className="font-extrabold text-base sm:text-lg tracking-tight">
                              {bus.operatorName}
                            </h3>
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 inline-flex items-center gap-1">
                              <CheckCircle2 aria-hidden="true" className="w-3 h-3" /> Verified Partner
                            </span>
                            {bus.rating && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 tabular-nums">
                                <Star aria-hidden="true" className="w-3 h-3 fill-amber-500 text-amber-500" />
                                {bus.rating}
                                <span className="text-[10px] opacity-75">({bus.reviewCount || 480})</span>
                              </span>
                            )}
                          </div>

                          <div className="text-xs text-slate-500 dark:text-slate-400 font-medium mb-4">
                            {bus.busType} · Reg:{' '}
                            <span className="font-mono text-slate-700 dark:text-slate-300">
                              {bus.registrationNumber || 'DL-01-PC-8812'}
                            </span>
                          </div>

                          {/* Route Timeline */}
                          <div
                            className={`grid grid-cols-1 sm:grid-cols-3 gap-4 py-3.5 px-4 rounded-xl border ${
                              isDark ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200/80'
                            }`}
                          >
                            <div>
                              <div className="text-lg sm:text-xl font-extrabold tabular-nums">
                                {bus.departureTime}
                              </div>
                              <div className="text-xs font-bold mt-0.5">{bus.fromCity}</div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                {bus.boardingPoints?.[0] || 'Kashmere Gate ISBT'}
                              </div>
                            </div>

                            <div className="flex flex-col items-center justify-center text-center">
                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest tabular-nums">
                                {bus.duration}
                              </span>
                              <div className="w-full max-w-[120px] h-0.5 bg-slate-300 dark:bg-slate-600 relative my-1.5">
                                <div className="w-2.5 h-2.5 rounded-full bg-[#C25E34] absolute -top-1 left-1/2 -translate-x-1/2" />
                              </div>
                              <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                                Direct Express
                              </span>
                            </div>

                            <div className="sm:text-right">
                              <div className="text-lg sm:text-xl font-extrabold tabular-nums">
                                {bus.arrivalTime}
                              </div>
                              <div className="text-xs font-bold mt-0.5">{bus.toCity}</div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                {bus.droppingPoints?.[0] || 'Central Bus Stand'}
                              </div>
                            </div>
                          </div>

                          {/* Amenities */}
                          <div className="flex flex-wrap items-center gap-1.5 mt-3">
                            {bus.amenities?.map((am: string, i: number) => (
                              <span
                                key={i}
                                className={`px-2.5 py-0.5 rounded-md text-[10px] font-semibold inline-flex items-center gap-1 border ${
                                  isDark
                                    ? 'bg-white/5 border-white/10 text-slate-300'
                                    : 'bg-slate-50 border-slate-200 text-slate-600'
                                }`}
                              >
                                <Check aria-hidden="true" className="w-2.5 h-2.5 text-[#C25E34]" />
                                {am}
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Fare & CTA */}
                        <div className="lg:border-l lg:border-slate-200 dark:lg:border-white/10 lg:pl-6 flex flex-row lg:flex-col items-center lg:items-end justify-between lg:justify-center gap-3 shrink-0">
                          <div className="text-left lg:text-right">
                            <div className="text-xs text-slate-400 line-through tabular-nums">
                              ₹{bus.originalFare || Math.round(bus.fare * 1.25)}
                            </div>
                            <div className="text-2xl sm:text-3xl font-extrabold text-[#C25E34] tabular-nums">
                              ₹{bus.fare}
                            </div>
                            <div className="text-[11px] font-bold text-amber-700 dark:text-amber-400 mt-0.5 tabular-nums">
                              {bus.availableSeats} Berths Left
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleOpenSeatPicker(bus)}
                            className="btn-search-gradient px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-1.5 cursor-pointer"
                          >
                            <span>Select Berths</span>
                            <ChevronRight aria-hidden="true" className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* =========================================================================
            3. INTERACTIVE 2+1 BERTH PICKER & PASSENGER MODAL
           ========================================================================= */}
        {selectedBus && (
          <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
            <div className={`rounded-3xl max-w-3xl w-full max-h-[92vh] overflow-y-auto p-5 sm:p-7 shadow-2xl border ${isDark ? 'bg-[#111827] border-white/15 text-white' : 'bg-white border-slate-200 text-[#0F172A]'}`}>
              <div className="flex items-start justify-between pb-4 border-b border-slate-200 dark:border-white/10">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-[#C25E34] text-white">
                      2+1 Coach Matrix
                    </span>
                    <h3 className="text-lg font-extrabold">
                      {selectedBus.operatorName} • {selectedBus.busType}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                    {selectedBus.fromCity} ({selectedBus.departureTime}) ➔ {selectedBus.toCity} ({selectedBus.arrivalTime})
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close berth selector"
                  onClick={() => setSelectedBus(null)}
                  className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 text-slate-500 cursor-pointer"
                >
                  <X aria-hidden="true" className="w-5 h-5" />
                </button>
              </div>

              <div className="flex gap-2 my-4">
                <button
                  type="button"
                  onClick={() => setActiveDeck('LOWER')}
                  className={`flex-1 py-2.5 text-xs font-extrabold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 ${
                    activeDeck === 'LOWER'
                      ? 'bg-[#C25E34] text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <Armchair aria-hidden="true" className="w-4 h-4" />
                  <span>Lower Deck (L1 – L18)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveDeck('UPPER')}
                  className={`flex-1 py-2.5 text-xs font-extrabold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 ${
                    activeDeck === 'UPPER'
                      ? 'bg-[#C25E34] text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <Bed aria-hidden="true" className="w-4 h-4" />
                  <span>Upper Deck (U1 – U18)</span>
                </button>
              </div>

              <div className="p-4 sm:p-6 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 mb-6">
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-200 dark:border-white/10 text-xs font-bold text-slate-400 uppercase tracking-widest">
                  <span>Front Entrance</span>
                  <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                    <Navigation aria-hidden="true" className="w-3.5 h-3.5 text-[#C25E34]" /> Driver Cabin
                  </span>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 max-w-lg mx-auto">
                  {selectedBus.seats
                    ?.filter((s: any) => s.deck === activeDeck)
                    .map((seat: any) => {
                      const isSelected = selectedSeats.includes(seat.number);
                      const isBooked = seat.isBooked;

                      return (
                        <button
                          key={seat.id}
                          type="button"
                          disabled={isBooked}
                          onClick={() => toggleSeat(seat.number, isBooked)}
                          className={`h-20 rounded-xl flex flex-col justify-between p-2 border-2 transition-all cursor-pointer relative ${
                            isBooked
                              ? 'bg-slate-200/80 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-400 cursor-not-allowed opacity-55'
                              : isSelected
                              ? 'bg-[#C25E34] border-[#8F3512] text-white shadow-md scale-105 font-extrabold'
                              : 'bg-white dark:bg-[#0B0F19] border-slate-300 dark:border-white/15 hover:border-[#C25E34]'
                          }`}
                        >
                          <div className={`w-6 h-1.5 rounded-full mx-auto ${isSelected ? 'bg-white/70' : 'bg-slate-300 dark:bg-slate-600'}`} />
                          <span className="text-xs font-extrabold tabular-nums">{seat.number}</span>
                          <span className={`text-[10px] font-bold tabular-nums ${isSelected ? 'text-amber-100' : 'text-slate-500 dark:text-slate-400'}`}>
                            {isBooked ? 'Sold' : `₹${seat.fare}`}
                          </span>
                        </button>
                      );
                    })}
                </div>

                <div className="flex flex-wrap items-center justify-center gap-5 mt-5 pt-3 border-t border-slate-200 dark:border-white/10 text-xs font-semibold">
                  <div className="flex items-center gap-1.5">
                    <div className="w-4 h-4 rounded bg-white border-2 border-slate-300" />
                    <span>Available</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-4 h-4 rounded bg-[#C25E34] border-2 border-[#8F3512]" />
                    <span>Selected</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-4 h-4 rounded bg-slate-300 border-2 border-slate-400 opacity-60" />
                    <span>Booked</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                <div>
                  <label htmlFor="boarding-select" className="block text-xs font-bold mb-1">
                    Boarding Point
                  </label>
                  <select
                    id="boarding-select"
                    value={selectedBoardingPoint}
                    onChange={(e) => setSelectedBoardingPoint(e.target.value)}
                    className={`w-full p-3 rounded-xl border text-xs font-bold focus:outline-none ${isDark ? 'bg-white/5 border-white/15 text-white' : 'bg-white border-slate-300 text-[#0F172A]'}`}
                  >
                    {selectedBus.boardingPoints?.map((bp: string, i: number) => (
                      <option key={i} value={bp} className="text-slate-900 bg-white">
                        {selectedBus.departureTime} • {bp}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="dropping-select" className="block text-xs font-bold mb-1">
                    Drop-off Point
                  </label>
                  <select
                    id="dropping-select"
                    value={selectedDroppingPoint}
                    onChange={(e) => setSelectedDroppingPoint(e.target.value)}
                    className={`w-full p-3 rounded-xl border text-xs font-bold focus:outline-none ${isDark ? 'bg-white/5 border-white/15 text-white' : 'bg-white border-slate-300 text-[#0F172A]'}`}
                  >
                    {selectedBus.droppingPoints?.map((dp: string, i: number) => (
                      <option key={i} value={dp} className="text-slate-900 bg-white">
                        {selectedBus.arrivalTime} • {dp}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {selectedSeats.length > 0 && (
                <form onSubmit={handleConfirmBooking} className="space-y-4 pt-4 border-t border-slate-200 dark:border-white/10">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <h4 className="text-sm font-extrabold uppercase tracking-wider">
                      Passenger Details ({selectedSeats.length} Berths)
                    </h4>
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold">
                      {tripType === 'ROUND_TRIP' ? 'Valid for Outbound & Return Journeys' : 'Required for Digital M-Ticket'}
                    </span>
                  </div>

                  {savedTravelersList.length > 0 && (
                    <div className="p-3 bg-slate-50 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 space-y-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                        1-Click Autofill from Saved Co-Travelers:
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {savedTravelersList.map((st) => (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => {
                              const target = passengers.find((p) => !p.name) || passengers[0];
                              if (target) {
                                updatePassengerField(target.seatNo, 'name', `${st.firstName} ${st.lastName}`);
                                if (st.age) updatePassengerField(target.seatNo, 'age', String(st.age));
                                if (st.gender) updatePassengerField(target.seatNo, 'gender', st.gender);
                                if (st.phone && !contactPhone) setContactPhone(st.phone);
                                if (st.email && !contactEmail) setContactEmail(st.email);
                              }
                            }}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0B0F19] text-xs font-bold hover:border-[#C25E34] transition-all cursor-pointer"
                          >
                            <UserCheck aria-hidden="true" className="w-3.5 h-3.5 text-[#C25E34]" />
                            <span>{st.firstName} {st.lastName}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {passengers.map((p, idx) => (
                    <div
                      key={p.seatNo}
                      className="p-4 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center"
                    >
                      <div className="sm:col-span-2">
                        <span className="text-[10px] font-extrabold uppercase text-[#C25E34] block">
                          Passenger {idx + 1}
                        </span>
                        <strong className="text-sm font-extrabold tabular-nums">Berth {p.seatNo}</strong>
                      </div>

                      <div className="sm:col-span-6">
                        <label className="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">
                          Full Name
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Rahul Sharma"
                          value={p.name}
                          onChange={(e) => updatePassengerField(p.seatNo, 'name', e.target.value)}
                          className={`w-full p-2.5 rounded-lg border text-xs font-bold focus:outline-none ${isDark ? 'bg-[#0B0F19] border-white/15 text-white' : 'bg-white border-slate-300 text-[#0F172A]'}`}
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">
                          Age
                        </label>
                        <input
                          type="number"
                          required
                          min="1"
                          max="99"
                          placeholder="Age"
                          value={p.age}
                          onChange={(e) => updatePassengerField(p.seatNo, 'age', e.target.value)}
                          className={`w-full p-2.5 rounded-lg border text-xs font-bold text-center focus:outline-none ${isDark ? 'bg-[#0B0F19] border-white/15 text-white' : 'bg-white border-slate-300 text-[#0F172A]'}`}
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">
                          Gender
                        </label>
                        <select
                          value={p.gender}
                          onChange={(e) => updatePassengerField(p.seatNo, 'gender', e.target.value as any)}
                          className={`w-full p-2.5 rounded-lg border text-xs font-bold focus:outline-none ${isDark ? 'bg-[#0B0F19] border-white/15 text-white' : 'bg-white border-slate-300 text-[#0F172A]'}`}
                        >
                          <option value="M" className="text-slate-900 bg-white">Male</option>
                          <option value="F" className="text-slate-900 bg-white">Female</option>
                        </select>
                      </div>
                    </div>
                  ))}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label htmlFor="bus-contact-phone" className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                        Contact Mobile (GPS Driver SMS)
                      </label>
                      <input
                        id="bus-contact-phone"
                        type="tel"
                        required
                        autoComplete="tel"
                        placeholder="+91 98765 43210"
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                        className={`w-full p-3 rounded-xl border text-xs font-bold focus:outline-none ${isDark ? 'bg-[#0B0F19] border-white/15 text-white' : 'bg-white border-slate-300 text-[#0F172A]'}`}
                      />
                    </div>
                    <div>
                      <label htmlFor="bus-contact-email" className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                        Email Address (Digital M-Ticket)
                      </label>
                      <input
                        id="bus-contact-email"
                        type="email"
                        required
                        autoComplete="email"
                        placeholder="guest@example.com"
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        className={`w-full p-3 rounded-xl border text-xs font-bold focus:outline-none ${isDark ? 'bg-[#0B0F19] border-white/15 text-white' : 'bg-white border-slate-300 text-[#0F172A]'}`}
                      />
                    </div>
                  </div>

                  <div className="pt-1">
                    <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-bold">
                      <input
                        type="checkbox"
                        checked={saveToProfile}
                        onChange={(e) => setSaveToProfile(e.target.checked)}
                        className="accent-[#C25E34] h-4 w-4 rounded"
                      />
                      <span>Save these passenger details to my Co-Travelers directory</span>
                    </label>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-slate-200 dark:border-white/10">
                    <div>
                      <div className="text-xs text-slate-500 font-bold">
                        Berths: <span className="text-[#C25E34] tabular-nums">{selectedSeats.join(', ')}</span>
                        {tripType === 'ROUND_TRIP' && (
                          <span className="ml-2 bg-emerald-100 text-emerald-800 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full">
                            Round Trip (10% Off Return)
                          </span>
                        )}
                      </div>
                      <div className="text-2xl font-extrabold tabular-nums mt-0.5">
                        ₹
                        {(tripType === 'ROUND_TRIP'
                          ? Math.round(selectedSeats.length * selectedBus.fare * 1.9)
                          : selectedSeats.length * selectedBus.fare
                        ).toLocaleString('en-IN')}{' '}
                        <span className="text-xs font-normal text-slate-400">+ 5% GST</span>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={bookingLoading}
                      className="btn-search-gradient w-full sm:w-auto px-7 py-3 rounded-xl font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Ticket aria-hidden="true" className="w-4 h-4" />
                      <span>{bookingLoading ? 'Issuing M-Ticket...' : 'Confirm & Reserve Berths'}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}

        {/* =========================================================================
            4. DIGITAL M-TICKET CONFIRMATION PASS MODAL
           ========================================================================= */}
        {confirmedBooking && (
          <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
            <div className={`rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border text-center ${isDark ? 'bg-[#111827] border-white/15 text-white' : 'bg-white border-slate-200 text-[#0F172A]'}`}>
              <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-3 shadow-sm">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <h3 className="text-2xl font-extrabold">Bus Reservation Confirmed</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Your official M-Ticket has been issued. Present this boarding pass at the pickup terminal.
              </p>

              <div className="p-5 rounded-2xl bg-slate-50 dark:bg-white/5 text-left my-5 space-y-3 border border-slate-200 dark:border-white/10">
                <div className="flex justify-between items-center pb-3 border-b border-slate-200 dark:border-white/10">
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold uppercase block">PNR Number</span>
                    <strong className="text-base font-mono font-extrabold text-[#C25E34] tabular-nums">
                      {confirmedBooking.pnr}
                    </strong>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 font-bold uppercase block">Status</span>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-emerald-100 text-emerald-800">
                      Confirmed
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[10px] font-bold uppercase">Operator</span>
                    <strong className="font-bold">{confirmedBooking.busOperator}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] font-bold uppercase">Journey Date</span>
                    <strong className="font-bold tabular-nums">{confirmedBooking.travelDate}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] font-bold uppercase">Route</span>
                    <strong className="font-bold">
                      {confirmedBooking.fromCity} ➔ {confirmedBooking.toCity}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] font-bold uppercase">Assigned Berths</span>
                    <span className="font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {confirmedBooking.seatNumbers?.join(', ')}
                    </span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200 dark:border-white/10 text-xs">
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">Boarding Point</span>
                  <p className="font-semibold mt-0.5">
                    {confirmedBooking.boardingPoint} (Departure: {confirmedBooking.departureTime})
                  </p>
                </div>

                {confirmedBooking.tripType === 'ROUND_TRIP' && (
                  <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-800 space-y-1 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-emerald-800 dark:text-emerald-300 uppercase text-[10px] tracking-wider flex items-center gap-1">
                        <Repeat aria-hidden="true" className="w-3 h-3 text-emerald-600" /> Return Journey Pass
                      </span>
                      <span className="font-mono font-extrabold text-emerald-700 dark:text-emerald-400">
                        {confirmedBooking.returnPnr}
                      </span>
                    </div>
                    <div className="font-semibold">
                      {confirmedBooking.toCity} ➔ {confirmedBooking.fromCity} • Return: {confirmedBooking.returnDate}
                    </div>
                    <div className="text-[11px] text-emerald-700 dark:text-emerald-400">
                      ✓ 10% Round-Trip discount applied • Berths {confirmedBooking.seatNumbers?.join(', ')}
                    </div>
                  </div>
                )}

                <div className="flex justify-between items-center pt-3 border-t border-slate-200 dark:border-white/10 text-sm">
                  <span className="font-bold text-slate-600 dark:text-slate-300">Total Amount Paid</span>
                  <span className="font-extrabold text-xl text-[#C25E34] tabular-nums">
                    ₹{confirmedBooking.totalPayable?.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex-1 py-3 rounded-xl border border-slate-300 dark:border-white/20 font-bold text-xs hover:bg-slate-50 dark:hover:bg-white/5 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Printer aria-hidden="true" className="w-4 h-4" />
                  <span>Print Ticket</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmedBooking(null)}
                  className="btn-search-gradient flex-1 py-3 rounded-xl font-bold text-xs cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default function BusesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-8">
          <Loader2 className="h-8 w-8 animate-spin text-[#C25E34]" />
        </div>
      }
    >
      <BusesContent />
    </Suspense>
  );
}
