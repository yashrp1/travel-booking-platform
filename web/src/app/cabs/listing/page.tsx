'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import {
  Car,
  Users,
  Briefcase,
  Wind,
  ShieldCheck,
  CheckCircle2,
  ChevronDown,
  Info,
  ArrowRight,
  Clock,
  MapPin,
  Loader2,
} from 'lucide-react';
import type { CabPackage } from '@/data/mock-data';
import { apiClient } from '@/lib/api-client';
import { getSavedTravelers, saveTraveler, SavedTraveler } from '@/lib/saved-travelers';

function CabListingContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const tripType = searchParams.get('tripType') || 'ONE_WAY';
  const fromCity = searchParams.get('from') || 'New Delhi';
  const toCity = searchParams.get('to') || 'Agra';
  const dateParam = searchParams.get('date') || '2026-12-05';
  const timeParam = searchParams.get('time') || '07:00 AM';
  const flightParam = searchParams.get('flight');
  const terminalParam = searchParams.get('terminal');
  const meetParam = searchParams.get('meetAndGreet') === 'true';

  // Distance & Options from API
  const [estimatedDistance, setEstimatedDistance] = useState<number>(240);
  const [availableCabs, setAvailableCabs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [selectedCabId, setSelectedCabId] = useState<string>('');
  const [selectedCabDetails, setSelectedCabDetails] = useState<any | null>(null);
  const [isBooking, setIsBooking] = useState<boolean>(false);
  const [showRouteMap, setShowRouteMap] = useState<boolean>(false);

  // Cab Passenger Checkout Modal State
  const [bookingCabTarget, setBookingCabTarget] = useState<any | null>(null);
  const [cabPassengerName, setCabPassengerName] = useState('');
  const [cabPassengerPhone, setCabPassengerPhone] = useState('');
  const [cabPassengerEmail, setCabPassengerEmail] = useState('');
  const [cabPickupAddress, setCabPickupAddress] = useState('');
  const [cabDropAddress, setCabDropAddress] = useState('');
  const [savedTravelersList, setSavedTravelersList] = useState<SavedTraveler[]>([]);

  useEffect(() => {
    setSavedTravelersList(getSavedTravelers());
    try {
      const stored = localStorage.getItem('wanderstay_customer_profile');
      if (stored) {
        const p = JSON.parse(stored);
        if (p.name) setCabPassengerName(p.name);
        if (p.phone) setCabPassengerPhone(p.phone);
        if (p.email) setCabPassengerEmail(p.email);
      }
    } catch {}
  }, []);

  useEffect(() => {
    let active = true;
    async function fetchQuote() {
      setIsLoading(true);
      try {
        const quote = await apiClient.getCabQuote({
          tripType,
          pickupLocation: fromCity,
          dropLocation: toCity,
          departureDate: dateParam,
          pickupTime: timeParam,
        });
        if (active && quote) {
          if (quote.estimatedDistanceKm) setEstimatedDistance(quote.estimatedDistanceKm);
          if (quote.options && quote.options.length > 0) {
            setAvailableCabs(quote.options);
            setSelectedCabId(quote.options[0].id);
          } else {
            setAvailableCabs([]);
          }
        }
      } catch {
        if (active) setAvailableCabs([]);
      } finally {
        if (active) setIsLoading(false);
      }
    }
    fetchQuote();
    return () => {
      active = false;
    };
  }, [tripType, fromCity, toCity, dateParam, timeParam]);

  const handleBookCab = (cab: CabPackage) => {
    setCabPickupAddress(`${fromCity} Pickup Point`);
    setCabDropAddress(`${toCity} Drop Point`);
    setBookingCabTarget(cab);
  };

  const handleConfirmCabCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingCabTarget) return;
    setIsBooking(true);
    try {
      const cab = bookingCabTarget;
      const baseFare = Math.round(cab.baseFarePerKm * estimatedDistance);
      const tollTaxes = Math.round(cab.driverAllowance || 450);

      const booking = await apiClient.initiateCabBooking({
        cabVehicleId: cab.id,
        cabCategoryId: cab.category.toLowerCase(),
        tripType,
        sourceCity: fromCity,
        destinationCity: toCity,
        pickupDate: dateParam,
        pickupTime: timeParam,
        passengerName: cabPassengerName.trim(),
        passengerPhone: cabPassengerPhone.trim(),
        passengerEmail: cabPassengerEmail.trim(),
        pickupAddress: cabPickupAddress.trim() || `${fromCity} Pickup Point`,
        dropAddress: cabDropAddress.trim() || `${toCity} Drop Point`,
        baseFare,
        tollTaxes,
      });

      await apiClient.verifyPayment({
        bookingReference: booking.bookingReference,
        razorpayOrderId: booking.razorpayOrderId || `order_cab_${Date.now()}`,
        razorpayPaymentId: `pay_cab_${Date.now()}`,
        razorpaySignature: 'sandbox_verified',
      });

      if (cabPassengerName.trim()) {
        const parts = cabPassengerName.trim().split(' ');
        saveTraveler({
          firstName: parts[0] || 'Traveler',
          lastName: parts.slice(1).join(' ') || 'Guest',
          phone: cabPassengerPhone.trim(),
          email: cabPassengerEmail.trim(),
        });
      }

      setBookingCabTarget(null);
      router.push(
        `/cabs/confirmation?ref=${booking.bookingReference}&cab=${encodeURIComponent(
          cab.name
        )}&category=${cab.category}&from=${encodeURIComponent(
          fromCity
        )}&to=${encodeURIComponent(toCity)}&fare=${booking.totalPayable}&date=${dateParam}&time=${encodeURIComponent(
          timeParam
        )}`
      );
    } catch (err: any) {
      alert(err.message || 'Cab reservation could not be processed. Please try again.');
    } finally {
      setIsBooking(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[#F8FAFC] dark:bg-[#0B0F19] text-[#0F172A] dark:text-white transition-colors duration-200">
      <Header activeTab="cabs" />

      {/* Enterprise Sticky Route Modifier Bar */}
      <div className="bg-[#0F172A] text-white py-3 border-b border-slate-800 sticky top-16 sm:top-18 z-30 shadow-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                Trip Route
              </span>
              <strong className="text-white text-sm sm:text-base font-extrabold tracking-tight">
                {fromCity} &rarr; {toCity}
              </strong>
            </div>

            <div className="h-6 w-px bg-white/15 hidden sm:block" />

            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                Departure
              </span>
              <span className="text-slate-200 font-semibold tabular-nums">
                {dateParam} at {timeParam}
              </span>
            </div>

            <div className="h-6 w-px bg-white/15 hidden sm:block" />

            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                Est. Distance
              </span>
              <span className="text-emerald-400 font-bold tabular-nums">
                ~{estimatedDistance} km (4 hrs 15 mins)
              </span>
            </div>
          </div>

          <Link
            href="/"
            className="rounded-lg bg-[#C25E34] hover:bg-[#A84A24] px-4 py-1.5 text-xs font-bold text-white transition-colors uppercase tracking-wider cursor-pointer"
          >
            Modify Route
          </Link>
        </div>
      </div>

      {/* Main Cabs Stream */}
      <main className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">
              Available Cabs for {fromCity} to {toCity}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Guaranteed on-time pickup · Police-verified chauffeurs · Instant confirmation
            </p>
          </div>
          <span className="text-xs text-slate-700 dark:text-slate-200 font-bold flex items-center gap-1.5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/15 px-3 py-1.5 rounded-lg self-start sm:self-auto shadow-2xs">
            <CheckCircle2 aria-hidden="true" className="h-4 w-4 text-emerald-600" />
            <span>Zero Hidden Driver Charges</span>
          </span>
        </div>

        {/* Airport Flight Tracking Banner */}
        {flightParam && (
          <div className="rounded-xl bg-slate-100 dark:bg-[#111827] border border-slate-300 dark:border-white/15 p-3 flex flex-wrap items-center justify-between gap-2 text-xs font-bold shadow-xs">
            <div className="flex items-center gap-2">
              <span aria-hidden="true" className="text-base">✈️</span>
              <span>
                Airport Flight Auto-Sync Active: <strong className="text-[#C25E34]">{flightParam}</strong> ({terminalParam || 'Terminal Arrivals'})
              </span>
            </div>
            {meetParam && (
              <span className="bg-[#C25E34] text-white text-[10px] uppercase font-extrabold px-2.5 py-1 rounded-md shadow-2xs">
                Chauffeur Placard Meet &amp; Greet
              </span>
            )}
          </div>
        )}

        {/* Chauffeur Trust Banner */}
        <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/15 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300 shadow-2xs">
          <div className="flex flex-wrap items-center gap-2">
            <ShieldCheck aria-hidden="true" className="h-4 w-4 text-[#C25E34]" />
            <strong className="text-[#0F172A] dark:text-white">WanderStay Cab Promise:</strong>
            <span>Police-verified chauffeurs</span>
            <span>·</span>
            <span>Pre-trip sanitization</span>
            <span>·</span>
            <span>No surge pricing</span>
          </div>
          <span className="text-[11px] font-bold text-[#C25E34] bg-[#C25E34]/10 px-2.5 py-0.5 rounded-md tabular-nums">
            4.9★ Fleet Rating
          </span>
        </div>

        {/* MMT FEATURE: Highway Corridor Route Map Preview */}
        <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
          <div className="p-3.5 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#C25E34]" />
              <span className="font-bold text-slate-900">Corridor Route Map:</span>
              <span className="text-slate-600 font-semibold">{fromCity} ➔ {toCity} (~{estimatedDistance} km via National Highway)</span>
            </div>
            <button
              type="button"
              onClick={() => setShowRouteMap(!showRouteMap)}
              className="text-[#C25E34] hover:text-[#A84F2A] font-bold cursor-pointer transition-colors"
            >
              {showRouteMap ? 'Hide Route Map ▲' : 'Show Highway Route Map ▼'}
            </button>
          </div>
          {showRouteMap && (
            <div className="h-64 w-full border-t border-slate-100 relative bg-slate-50">
              <iframe
                title="Cab Highway Route Map"
                width="100%"
                height="100%"
                style={{ border: 0 }}
                loading="lazy"
                allowFullScreen
                referrerPolicy="no-referrer-when-downgrade"
                src={`https://www.google.com/maps?q=${encodeURIComponent(`${fromCity} to ${toCity}`)}&output=embed`}
              />
            </div>
          )}
        </div>

        {/* Cabs List */}
        <div className="space-y-4">
          {isLoading ? (
            <div className="p-12 text-center text-slate-500 font-semibold bg-white rounded-2xl border border-slate-200">
              <Loader2 className="h-6 w-6 animate-spin mx-auto text-[#C25E34] mb-2" />
              <span>Fetching live commercial fleet quotes from database...</span>
            </div>
          ) : availableCabs.length > 0 ? (
            availableCabs.map((cab) => {
              const calculatedFare = cab.totalEstimatedFare || Math.round(
                (cab.baseFarePerKm || 13) * estimatedDistance + (cab.driverAllowance || 350)
              );
              return (
                <div
                  key={cab.id}
                  className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-xs hover:shadow-md transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
                >
                  {/* Left Vehicle Image & Category */}
                  <div className="flex items-center gap-4">
                    <div className="h-24 w-36 rounded-xl bg-slate-50 overflow-hidden shrink-0 border border-slate-200 p-1 flex items-center justify-center">
                      <img
                        src={cab.imageUrl || 'https://images.unsplash.com/photo-1550355291-bbee04a92027?w=600'}
                        alt={cab.name}
                        className="h-full w-full object-cover rounded-lg"
                      />
                    </div>
                    <div>
                      <span className="rounded bg-slate-900 text-white px-2 py-0.5 text-[10px] font-black uppercase tracking-wider">
                        {cab.category}
                      </span>
                      <h3 className="text-xl font-black text-slate-900 mt-1">
                        {cab.name}
                      </h3>
                      <p className="text-xs text-slate-500">{cab.modelExamples}</p>

                      {/* Capacity Specs */}
                      <div className="mt-2 flex items-center gap-3 text-xs text-slate-600">
                        <span className="flex items-center gap-1 font-semibold">
                          <Users className="h-3.5 w-3.5 text-slate-400" /> {cab.seatCapacity} Seats
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1 font-semibold">
                          <Briefcase className="h-3.5 w-3.5 text-slate-400" /> {cab.luggageCapacity} Bags
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1 text-amber-500 font-bold">
                          <Wind className="h-3.5 w-3.5" /> AC Included
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Center Inclusions & Highlights */}
                  <div className="text-xs text-slate-600 space-y-1">
                    <div className="flex items-center gap-1 text-stone-700 font-semibold">
                      <CheckCircle2 className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                      <span>Free cancellation up to 6 hrs prior</span>
                    </div>
                    <div className="flex items-center gap-1 text-slate-700 font-medium">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#C25E34] shrink-0" />
                      <span>Includes {estimatedDistance} km allowance</span>
                    </div>
                    <div className="text-slate-500 text-[11px]">
                      Extra km fare: ₹{cab.extraKmRate || cab.baseFarePerKm || 13}/km after {estimatedDistance} km
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedCabDetails(cab)}
                      className="text-[11px] font-bold text-[#C25E34] hover:underline flex items-center gap-1 pt-1 cursor-pointer"
                    >
                      <Info className="h-3 w-3" />
                      <span>View Inclusions, Exclusions &amp; T&amp;C</span>
                    </button>
                  </div>

                  {/* Right Pricing & Book Action */}
                  <div className="text-left md:text-right shrink-0 w-full md:w-auto pt-3 md:pt-0 border-t md:border-t-0 border-slate-100 flex md:flex-col justify-between items-center md:items-end">
                    <div>
                      <div className="flex items-baseline gap-1 md:justify-end">
                        <span className="text-2xl font-black text-slate-900">
                          ₹{calculatedFare.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-500 block font-medium">
                        toll &amp; state tax payable at booths
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={isBooking}
                      onClick={() => handleBookCab(cab)}
                      className="mt-3 btn-search-gradient rounded-full px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-md cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                    >
                      {isBooking ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          <span>Reserving...</span>
                        </>
                      ) : (
                        <>
                          <span>Book Cab</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
              <Car className="h-10 w-10 text-slate-300 mx-auto mb-2" />
              <h3 className="text-base font-bold text-slate-900">No Cabs Available on this Route</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                We couldn&apos;t find available cabs for this corridor and date. Please try selecting a different date or another nearby pickup location.
              </p>
            </div>
          )}
        </div>
      </main>

      {/* MMT Inclusions & Exclusions Modal */}
      {selectedCabDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-xl bg-white rounded-3xl shadow-2xl p-6 sm:p-8 space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-[#C25E34] border border-blue-200 px-2 py-0.5 rounded">
                  {selectedCabDetails.category} PACKAGE
                </span>
                <h3 className="text-xl font-black text-slate-900 mt-1">
                  {selectedCabDetails.name} ({selectedCabDetails.modelExamples})
                </h3>
                <p className="text-xs text-slate-500">Route: {fromCity} &rarr; {toCity} (~{estimatedDistance} km)</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCabDetails(null)}
                className="p-1.5 rounded-full hover:bg-slate-100 cursor-pointer text-slate-500"
              >
                ✕
              </button>
            </div>

            {/* Inclusions vs Exclusions Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-stone-100/70 border border-stone-200 rounded-2xl p-4 space-y-2">
                <h4 className="text-xs font-bold text-stone-800 flex items-center gap-1.5 uppercase tracking-wider">
                  <CheckCircle2 className="h-4 w-4 text-amber-500" />
                  What&apos;s Included
                </h4>
                <ul className="text-xs text-stone-900 space-y-1.5 leading-relaxed font-medium">
                  <li>✓ Base travel allowance of {estimatedDistance} kms</li>
                  <li>✓ Chauffeur charges &amp; night halt allowances</li>
                  <li>✓ Fuel charges for the entire scheduled route</li>
                  <li>✓ Full Air Conditioning across hills &amp; plains</li>
                  <li>✓ 45 minutes delay grace period at pickup</li>
                </ul>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2">
                <h4 className="text-xs font-bold text-slate-700 flex items-center gap-1.5 uppercase tracking-wider">
                  <Info className="h-4 w-4 text-[#C25E34]" />
                  What&apos;s Excluded
                </h4>
                <ul className="text-xs text-slate-600 space-y-1.5 leading-relaxed">
                  <li>• Toll tax &amp; FASTag charges (Payable actuals)</li>
                  <li>• State border entry taxes (for interstate trips)</li>
                  <li>• Airport entry / parking tickets if applicable</li>
                  <li>• Extra kms beyond {estimatedDistance} km: ₹{selectedCabDetails.extraKmRate}/km</li>
                  <li>• Extra waiting charges after 45 mins: ₹150/hr</li>
                </ul>
              </div>
            </div>

            {/* Luggage & Cancellation Guidelines */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 text-xs space-y-2">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="font-bold text-slate-900">Luggage Advisory:</span>
                <span className="text-slate-600">
                  {selectedCabDetails.luggageCapacity} large bags (up to 25kg each) + 2 handbags
                </span>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="font-bold text-slate-900">Cancellation Policy:</span>
                <span className="font-bold text-amber-500">
                  100% Full Refund up to 6 hours before departure
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSelectedCabDetails(null)}
                className="px-5 py-2.5 rounded-full border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Close Details
              </button>
              <button
                type="button"
                disabled={isBooking}
                onClick={() => {
                  const cab = selectedCabDetails;
                  setSelectedCabDetails(null);
                  handleBookCab(cab);
                }}
                className="btn-search-gradient rounded-full px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-md cursor-pointer disabled:opacity-50"
              >
                Proceed to Book Cab
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cab Passenger & Pickup Details Checkout Modal */}
      {bookingCabTarget && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4 animate-fade-in">
          <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl p-6 sm:p-7 space-y-5 max-h-[92vh] overflow-y-auto border border-slate-200">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider bg-orange-50 text-[#C25E34] px-2 py-0.5 rounded">
                  {bookingCabTarget.category} · {fromCity} ➔ {toCity}
                </span>
                <h3 className="text-lg font-extrabold text-[#0F172A] mt-1">
                  Confirm Passenger &amp; Pickup Details
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setBookingCabTarget(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {savedTravelersList.length > 0 && (
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                  1-Click Autofill Co-Traveler:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {savedTravelersList.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        setCabPassengerName(`${st.firstName} ${st.lastName}`.trim());
                        if (st.phone) setCabPassengerPhone(st.phone);
                        if (st.email) setCabPassengerEmail(st.email);
                      }}
                      className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800 hover:border-[#C25E34] cursor-pointer"
                    >
                      {st.firstName} {st.lastName}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={handleConfirmCabCheckout} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                  Passenger Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rahul Sharma"
                  value={cabPassengerName}
                  onChange={(e) => setCabPassengerName(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 font-semibold text-slate-900 focus:outline-none focus:border-[#C25E34]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                    Mobile Number *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="+91 98765 43210"
                    value={cabPassengerPhone}
                    onChange={(e) => setCabPassengerPhone(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-semibold text-slate-900 focus:outline-none focus:border-[#C25E34]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="traveler@example.com"
                    value={cabPassengerEmail}
                    onChange={(e) => setCabPassengerEmail(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-semibold text-slate-900 focus:outline-none focus:border-[#C25E34]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                  Exact Pickup Address *
                </label>
                <input
                  type="text"
                  required
                  value={cabPickupAddress}
                  onChange={(e) => setCabPickupAddress(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 font-semibold text-slate-900 focus:outline-none focus:border-[#C25E34]"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                  Drop Address *
                </label>
                <input
                  type="text"
                  required
                  value={cabDropAddress}
                  onChange={(e) => setCabDropAddress(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 font-semibold text-slate-900 focus:outline-none focus:border-[#C25E34]"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Est. Payable</span>
                  <strong className="text-xl font-extrabold text-[#C25E34] tabular-nums">
                    ₹{(bookingCabTarget.totalEstimatedFare || Math.round((bookingCabTarget.baseFarePerKm || 13) * estimatedDistance + (bookingCabTarget.driverAllowance || 350))).toLocaleString('en-IN')}
                  </strong>
                </div>
                <button
                  type="submit"
                  disabled={isBooking}
                  className="btn-search-gradient px-6 py-2.5 rounded-xl font-bold text-white shadow-md cursor-pointer disabled:opacity-50"
                >
                  {isBooking ? 'Confirming...' : 'Pay & Confirm Cab'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}

export default function CabListingPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-slate-500">Loading cabs...</div>}>
      <CabListingContent />
    </Suspense>
  );
}
