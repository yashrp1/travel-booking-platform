'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Film,
  Compass,
  CalendarDays,
  Building2,
  Package,
  Bus,
  TrainFront,
  Plane,
  Sparkles,
} from 'lucide-react';

interface CategoryItem {
  slug: string;
  name: string;
  href: string;
  icon: React.ReactNode;
}

const DEFAULT_VERTICALS: CategoryItem[] = [
  { slug: 'hotels', name: 'Hotels', href: '/hotels/listing', icon: <Building2 className="h-6 w-6 text-[#C25E34]" /> },
  { slug: 'flight', name: 'Flight', href: '/services/flight', icon: <Plane className="h-6 w-6 text-sky-600" /> },
  { slug: 'train', name: 'Train', href: '/services/train', icon: <TrainFront className="h-6 w-6 text-indigo-600" /> },
  { slug: 'bus', name: 'Bus', href: '/buses', icon: <Bus className="h-6 w-6 text-emerald-600" /> },
  { slug: 'packages', name: 'Packages', href: '/services/packages', icon: <Package className="h-6 w-6 text-amber-600" /> },
  { slug: 'events', name: 'Events', href: '/services/events', icon: <CalendarDays className="h-6 w-6 text-rose-600" /> },
  { slug: 'adventure', name: 'Adventure', href: '/services/adventure', icon: <Compass className="h-6 w-6 text-teal-600" /> },
  { slug: 'movies', name: 'Movies', href: '/services/movies', icon: <Film className="h-6 w-6 text-purple-600" /> },
  { slug: 'other-services', name: 'Other Services', href: '/services/other-services', icon: <Sparkles className="h-6 w-6 text-slate-700" /> },
];

export function ServiceVerticalsGrid() {
  const [items, setItems] = useState<CategoryItem[]>(DEFAULT_VERTICALS);

  useEffect(() => {
    const baseUrl =
      process.env.NEXT_PUBLIC_API_URL ||
      'https://travel-booking-platform-z99z.onrender.com/api/v1';

    fetch(`${baseUrl}/services/categories`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (!Array.isArray(data) || data.length === 0) return;
        const existingSlugs = new Set(DEFAULT_VERTICALS.map((v) => v.slug));
        const extra: CategoryItem[] = data
          .filter((c: any) => c?.slug && !existingSlugs.has(c.slug))
          .map((c: any) => ({
            slug: c.slug,
            name: c.name || c.slug,
            href: `/services/${c.slug}`,
            icon: <Sparkles className="h-6 w-6 text-[#C25E34]" />,
          }));
        if (extra.length > 0) {
          setItems([...DEFAULT_VERTICALS, ...extra]);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <section className="max-w-6xl mx-auto px-4 py-6">
      <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-3">
        {items.map((item) => (
          <Link
            key={item.slug}
            href={item.href}
            className="flex flex-col items-center justify-center gap-2 p-3.5 rounded-2xl bg-white border border-slate-200 shadow-xs hover:shadow-md hover:border-[#C25E34]/40 transition-all text-center"
          >
            <div className="p-2.5 rounded-xl bg-slate-50">{item.icon}</div>
            <span className="text-xs font-bold text-slate-800 leading-tight">
              {item.name}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

