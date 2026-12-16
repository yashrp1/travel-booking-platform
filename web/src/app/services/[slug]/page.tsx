'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, MapPin, Sparkles } from 'lucide-react';

interface ServiceItem {
  id: string;
  title: string;
  subtitle: string;
  city: string;
  price: number | string;
  imageUrl?: string | null;
  category?: { slug: string; name: string; icon: string };
}

function DynamicServiceContent() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug || 'services';
  const [items, setItems] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [cityFilter, setCityFilter] = useState('');
  const [selectedItem, setSelectedItem] = useState<ServiceItem | null>(null);
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [serviceDate, setServiceDate] = useState('');
  const [extraField, setExtraField] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    const baseUrl =
      process.env.NEXT_PUBLIC_API_URL ||
      'https://travel-booking-platform-z99z.onrender.com/api/v1';
    const qs = new URLSearchParams({ category: slug });
    if (cityFilter) qs.set('city', cityFilter);

    fetch(`${baseUrl}/services/items?${qs.toString()}`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (active) setItems(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (active) setItems([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, cityFilter]);

  const title = slug
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 mb-2"
            >
              <ArrowLeft className="h-4 w-4" /> Back to Home
            </Link>
            <h1 className="text-3xl font-extrabold text-slate-900 flex items-center gap-2">
              <Sparkles className="h-6 w-6 text-[#C25E34]" />
              {title}
            </h1>
          </div>
          <input
            type="text"
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            placeholder="Filter by city..."
            className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#C25E34]"
          />
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-64 rounded-2xl bg-slate-200 animate-pulse" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-12 text-center">
            <p className="text-slate-600 font-medium">
              No {title.toLowerCase()} listings available yet.
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Super Admin can add categories and listings from the Admin Dashboard.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {items.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs hover:shadow-md transition-shadow"
              >
                {item.imageUrl && (
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-full h-44 object-cover"
                  />
                )}
                <div className="p-5">
                  <h2 className="font-bold text-slate-900 text-lg">{item.title}</h2>
                  {item.subtitle && (
                    <p className="text-sm text-slate-500 mt-1 line-clamp-2">{item.subtitle}</p>
                  )}
                  <div className="mt-4 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
                      <MapPin className="h-3.5 w-3.5" />
                      {item.city || 'All India'}
                    </span>
                    <span className="font-extrabold text-[#C25E34] text-base">
                      ₹{Number(item.price || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedItem(item);
                      setBookingSuccess('');
                    }}
                    className="mt-4 w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-[#C25E34] transition-colors"
                  >
                    Book Now
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedItem && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-extrabold text-slate-900">
              Book {selectedItem.title}
            </h3>
            <p className="text-xs text-slate-500">
              {selectedItem.city || 'All India'} • ₹
              {(Number(selectedItem.price || 0) * quantity).toLocaleString('en-IN')} total
            </p>
            {bookingSuccess ? (
              <div className="p-4 rounded-xl bg-emerald-50 text-emerald-800 text-sm font-medium">
                {bookingSuccess}
              </div>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setSubmitting(true);
                  setBookingError('');
                  try {
                    const baseUrl =
                      process.env.NEXT_PUBLIC_API_URL ||
                      'https://travel-booking-platform-z99z.onrender.com/api/v1';
                    const token =
                      typeof window !== 'undefined'
                        ? localStorage.getItem('token')
                        : null;
                    const res = await fetch(`${baseUrl}/services/bookings`, {
                      method: 'POST',
                      headers: {
                        'Content-Type': 'application/json',
                        ...(token ? { Authorization: `Bearer ${token}` } : {}),
                      },
                      body: JSON.stringify({
                        itemId: selectedItem.id,
                        guestName,
                        guestPhone,
                        guestEmail: guestEmail || undefined,
                        quantity,
                        details: {
                          category: slug,
                          date: serviceDate || undefined,
                          preference: extraField || undefined,
                        },
                      }),
                    });
                    const data = await res.json();
                    if (!res.ok) {
                      setBookingError(data?.message || 'Booking failed. Please try again.');
                    } else {
                      setBookingSuccess(
                        `Confirmed! Reference: ${data.bookingReference} (${quantity}x ${selectedItem.title})`,
                      );
                    }
                  } catch {
                    setBookingError('Network error while confirming booking.');
                  } finally {
                    setSubmitting(false);
                  }
                }}
                className="space-y-3"
              >
                <input
                  type="text"
                  required
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
                <input
                  type="tel"
                  required
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(e.target.value)}
                  placeholder="Mobile Number"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
                <input
                  type="email"
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                  placeholder="Email (optional)"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="date"
                    required
                    value={serviceDate}
                    onChange={(e) => setServiceDate(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                    placeholder="Qty"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <input
                  type="text"
                  value={extraField}
                  onChange={(e) => setExtraField(e.target.value)}
                  placeholder={
                    slug === 'movies'
                      ? 'Showtime & Seat Preference (e.g. 7:30 PM, Recliner)'
                      : slug === 'flight' || slug === 'train'
                      ? 'Origin City & Class (e.g. Delhi, Economy / 3AC)'
                      : 'Time Slot / Special Requests (optional)'
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
                {bookingError && (
                  <p className="text-xs font-medium text-red-600">{bookingError}</p>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 rounded-xl bg-[#C25E34] text-white text-sm font-bold disabled:opacity-50"
                >
                  {submitting ? 'Confirming...' : 'Confirm Booking'}
                </button>
              </form>
            )}
            <button
              onClick={() => setSelectedItem(null)}
              className="w-full py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function DynamicServicePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F4F6F8] flex items-center justify-center p-8 text-slate-500">Loading service...</div>}>
      <DynamicServiceContent />
    </Suspense>
  );
}
