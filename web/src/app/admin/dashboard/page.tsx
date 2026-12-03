'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  TrendingUp,
  Bus,
  Trash2,
  Hotel,
  Car,
  Users,
  CreditCard,
  ShieldAlert,
  ArrowUpRight,
  Sparkles,
  BarChart3,
  Calendar,
  CheckCircle2,
  Clock,
  XCircle,
  ToggleLeft,
  ToggleRight,
  Eye,
  LogOut,
  ShieldCheck,
  Building2,
  Tag,
  Plus,
  Percent,
  Menu,
  X,
  RefreshCw,
  Sliders,
} from 'lucide-react';
import { apiClient } from '@/lib/api-client';

function AdminSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C25E34] ${
        checked ? 'bg-[#C25E34]' : 'bg-slate-300'
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

export default function AdminDashboardPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [email, setEmail] = useState('admin@wanderstay.com');
  const [password, setPassword] = useState('SuperAdmin@2026');
  const [loginError, setLoginError] = useState('');
  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'APPROVALS' | 'PROPERTIES' | 'FLEET' | 'BUSES' | 'BOOKINGS' | 'COUPONS' | 'TICKETS' | 'SITE_CONFIG'>('OVERVIEW');

  // Dashboard Data State
  const [overview, setOverview] = useState<any>(null);
  const [pendingApprovals, setPendingApprovals] = useState<{ properties: any[]; vehicles: any[]; totalPending: number }>({
    properties: [],
    vehicles: [],
    totalPending: 0,
  });
  const [allProperties, setAllProperties] = useState<any[]>([]);
  const [allVehicles, setAllVehicles] = useState<any[]>([]);
  const [allBuses, setAllBuses] = useState<any[]>([]);
  const [isCreateBusOpen, setIsCreateBusOpen] = useState(false);
  const [newBus, setNewBus] = useState({
    operatorName: '',
    busType: 'BharatBenz AC Sleeper (2+1)',
    fromCity: '',
    toCity: '',
    departureTime: '08:30 PM',
    arrivalTime: '07:30 AM',
    duration: '11h 00m',
    fare: 1250,
    availableSeats: 24,
    amenities: 'Live Tracking, Clean Blanket, Charging Point, Free WiFi',
    registrationNumber: '',
  });
  const [allBookings, setAllBookings] = useState<any[]>([]);
  const [coupons, setCoupons] = useState<any[]>([]);
  const [isCreateCouponOpen, setIsCreateCouponOpen] = useState(false);
  const [newCoupon, setNewCoupon] = useState({
    code: '',
    title: '',
    discountType: 'FLAT',
    discountValue: 2000,
    category: 'HOTEL',
    minBookingAmount: 5000,
    validDays: 30,
  });
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [bookingCategoryFilter, setBookingCategoryFilter] = useState<'ALL' | 'HOTEL' | 'CAB' | 'BUS'>('ALL');
  const [bookingSearch, setBookingSearch] = useState('');
  const [siteConfig, setSiteConfig] = useState<any>({
    brandName: 'WanderStay',
    supportEmail: 'support@wanderstay.com',
    supportPhone: '+91 1800-102-9876',
    supportHours: '24x7 Priority Concierge',
    footerTagline:
      'Book curated hotels, boutique homestays, outstation cabs, and intercity luxury buses across India with instant confirmation and 24x7 support.',
    legalEntityName: 'WanderStay Travel Technologies',
    zeroCancelFee: 299,
    walletCoinsDiscount: 500,
    heroImageUrl: '/images/hero-mountains.jpg',
    busesHeroImageUrl: '/images/hero-mountains.jpg',
    defaultHotelImageUrl:
      'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&auto=format&fit=crop&q=80',
    defaultCabImageUrl:
      'https://images.unsplash.com/photo-1550355291-bbee04a92027?w=600&auto=format&fit=crop&q=80',
    defaultBusImageUrl:
      'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=600&auto=format&fit=crop&q=80',
    destinationImages: {
      goa: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=800&auto=format&fit=crop&q=80',
      manali: 'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=800&auto=format&fit=crop&q=80',
      jaipur: 'https://images.unsplash.com/photo-1477587458883-47145ed94245?w=800&auto=format&fit=crop&q=80',
      udaipur: 'https://images.unsplash.com/photo-1599661046289-e31897846e41?w=800&auto=format&fit=crop&q=80',
    },
    enableHotels: true,
    enableCabs: true,
    enableBuses: true,
    enableOffers: true,
    enableMyTrips: true,
    enableCurrencySelector: true,
    enableThemeToggle: true,
    enableAirportTransfers: true,
    enableRoundTripBuses: true,
    enableRouteMaps: true,
    enableZeroCancellation: true,
    enableWalletCoins: true,
    enableGstInvoicing: true,
    enableSavedTravelers: true,
    enablePayAtHotel: true,
    enableReviews: true,
    showPopularDestinations: true,
    showOffersSection: true,
    showFeaturedHotels: true,
    showCabFleetShowcase: true,
    showWhyChooseUs: true,
    heroTagline: 'TRAVEL MADE SIMPLE',
    heroTitle: 'Discover Stays & Rides for Your Next Journey',
    heroSubtitle:
      'Book verified boutique stays, highway chauffeur cabs, and luxury intercity buses — all in one seamless trip planner.',
    announcementText: '',
    maintenanceMode: false,
  });
  const [savingSiteConfig, setSavingSiteConfig] = useState(false);
  const [supportTickets, setSupportTickets] = useState<any[]>([]);
  const [newCityName, setNewCityName] = useState('');
  const [newCityUrl, setNewCityUrl] = useState('');

  const handleImageFileSelect = (file: File | undefined, onLoaded: (url: string) => void) => {
    if (!file) return;
    if (file.size > 1500000) {
      alert('Please choose an image smaller than 1.5 MB or paste an external image URL.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onLoaded(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  // Check saved session or auto-login
  useEffect(() => {
    const savedToken = typeof window !== 'undefined' ? localStorage.getItem('wanderstay_admin_token') : null;
    if (savedToken) {
      setIsAuthenticated(true);
      loadAllAdminData();
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoading(true);
    try {
      const res = await apiClient.adminLogin({ email, password });
      if (res.token) {
        localStorage.setItem('wanderstay_admin_token', res.token);
        setIsAuthenticated(true);
        await loadAllAdminData();
      }
    } catch (err: any) {
      setLoginError(err.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('wanderstay_admin_token');
    setIsAuthenticated(false);
  };

  const loadAllAdminData = async () => {
    setLoading(true);
    try {
      const [ov, pending, props, vehs, bks, cps, bss, cfg, tks] = await Promise.all([
        apiClient.getAdminOverview(),
        apiClient.getAdminPendingApprovals(),
        apiClient.getAdminProperties(),
        apiClient.getAdminVehicles(),
        apiClient.getAdminBookings(),
        apiClient.getAdminCoupons(),
        apiClient.getAdminBuses(),
        apiClient.getAdminSiteConfig().catch(() => null),
        apiClient.getAdminTickets().catch(() => []),
      ]);

      if (bss) setAllBuses(bss);
      if (cfg) setSiteConfig(cfg);
      if (Array.isArray(tks)) setSupportTickets(tks);

      if (ov) setOverview(ov);
      if (pending) setPendingApprovals(pending);
      if (props) setAllProperties(props);
      if (vehs) setAllVehicles(vehs);
      if (bks) setAllBookings(bks);
      if (cps) setCoupons(cps);
    } catch (err) {
      console.error('Failed to load admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDecision = async (type: 'PROPERTY' | 'VEHICLE', id: string, decision: 'APPROVE' | 'REJECT') => {
    try {
      const res = await apiClient.submitApprovalDecision({ type, id, decision });
      setActionFeedback(res.message);
      setTimeout(() => setActionFeedback(null), 4500);
      await loadAllAdminData();
    } catch (err: any) {
      alert('Error updating decision: ' + err.message);
    }
  };

  const handleToggleProperty = async (id: string) => {
    try {
      const res = await apiClient.toggleAdminProperty(id);
      setActionFeedback(res.message);
      setTimeout(() => setActionFeedback(null), 4500);
      await loadAllAdminData();
    } catch (err: any) {
      alert('Error toggling property: ' + err.message);
    }
  };

  const handleToggleBus = async (id: string) => {
    try {
      const res = await apiClient.toggleAdminBus(id);
      setActionFeedback(res.message);
      setTimeout(() => setActionFeedback(null), 4500);
      await loadAllAdminData();
    } catch (err: any) {
      alert('Error toggling bus: ' + err.message);
    }
  };

  const handleDeleteBus = async (id: string) => {
    if (!confirm('Are you sure you want to delete this bus route?')) return;
    try {
      const res = await apiClient.deleteAdminBus(id);
      setActionFeedback(res.message);
      setTimeout(() => setActionFeedback(null), 4500);
      await loadAllAdminData();
    } catch (err: any) {
      alert('Error deleting bus: ' + err.message);
    }
  };

  const handleCreateBus = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiClient.createAdminBus({
        ...newBus,
        amenities: newBus.amenities.split(',').map((s) => s.trim()).filter(Boolean),
        boardingPoints: [`Main ISBT ${newBus.fromCity}`, `Highway Toll Plaza`],
        droppingPoints: [`Central Bus Station ${newBus.toCity}`],
      });
      setActionFeedback(res.message);
      setTimeout(() => setActionFeedback(null), 4500);
      setIsCreateBusOpen(false);
      setNewBus({
        operatorName: '',
        busType: 'BharatBenz AC Sleeper (2+1)',
        fromCity: '',
        toCity: '',
        departureTime: '08:30 PM',
        arrivalTime: '07:30 AM',
        duration: '11h 00m',
        fare: 1250,
        availableSeats: 24,
        amenities: 'Live Tracking, Clean Blanket, Charging Point, Free WiFi',
        registrationNumber: 'DL 01 AB 9920',
      });
      await loadAllAdminData();
    } catch (err: any) {
      alert('Error creating bus: ' + err.message);
    }
  };

  const handleToggleVehicle = async (id: string) => {
    try {
      const res = await apiClient.toggleAdminVehicle(id);
      setActionFeedback(res.message);
      setTimeout(() => setActionFeedback(null), 4500);
      await loadAllAdminData();
    } catch (err: any) {
      alert('Error toggling vehicle: ' + err.message);
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.createAdminCoupon({
        code: newCoupon.code.toUpperCase(),
        title: newCoupon.title,
        discountType: newCoupon.discountType,
        discountValue: Number(newCoupon.discountValue),
        category: newCoupon.category,
        minBookingAmount: Number(newCoupon.minBookingAmount),
        validDays: Number(newCoupon.validDays),
      });
      setActionFeedback(`Campaign coupon "${newCoupon.code.toUpperCase()}" launched successfully!`);
      setIsCreateCouponOpen(false);
      setNewCoupon({
        code: '',
        title: '',
        discountType: 'FLAT',
        discountValue: 2000,
        category: 'HOTEL',
        minBookingAmount: 5000,
        validDays: 30,
      });
      const updated = await apiClient.getAdminCoupons();
      setCoupons(updated);
      setTimeout(() => setActionFeedback(null), 3000);
    } catch (err: any) {
      alert(err.message || 'Failed to create coupon');
    }
  };

  // If not logged in, render the secure Super Admin Login screen
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#F4F6F8] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-[#94A3B8]/40 overflow-hidden">
          {/* Header */}
          <div className="bg-[#0F172A] p-8 text-center text-[#F4F6F8] relative">
            <div className="h-14 w-14 mx-auto rounded-2xl bg-gradient-to-tr from-[#C25E34] via-[#0084FF] to-[#94A3B8] flex items-center justify-center mb-3 shadow-lg">
              <ShieldCheck className="h-7 w-7 text-white" />
            </div>
            <h1 className="text-xl font-black font-sans font-black tracking-tight">WanderStay Super Admin</h1>
            <p className="text-xs text-[#94A3B8] mt-1">Platform Operations, Supplier Verification &amp; Marketplace Control</p>
          </div>

          {/* Form */}
          <form onSubmit={handleLogin} className="p-8 space-y-5">
            {loginError && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
                <XCircle className="h-4 w-4 shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#0F172A] mb-1">
                Admin Master Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-[#94A3B8]/60 text-sm font-semibold text-[#0F172A] focus:ring-2 focus:ring-[#C25E34] outline-none"
                placeholder="admin@wanderstay.com"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#0F172A] mb-1">
                Master Security Key
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-[#94A3B8]/60 text-sm font-semibold text-[#0F172A] focus:ring-2 focus:ring-[#C25E34] outline-none"
                placeholder="••••••••••••"
              />
            </div>

            <div className="p-3.5 bg-[#F4F6F8] rounded-xl border border-[#94A3B8]/40 text-xs text-[#0F172A]/80">
              <p className="font-bold text-[#C25E34]">🔑 Launch Credentials Pre-Loaded:</p>
              <p className="mt-0.5 text-[11px]">Email: <span className="font-mono font-bold">admin@wanderstay.com</span></p>
              <p className="text-[11px]">Password: <span className="font-mono font-bold">SuperAdmin@2026</span></p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full btn-search-gradient text-white py-3.5 rounded-xl font-bold text-sm tracking-wide shadow-md hover:shadow-lg transition-all cursor-pointer"
            >
              {loading ? 'Authenticating...' : 'Enter Super Admin Console'}
            </button>

            <div className="text-center">
              <Link href="/" className="text-xs font-semibold text-[#C25E34] hover:underline">
                &larr; Return to Public Guest Website
              </Link>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // Authenticated Super Admin Dashboard
  const navGroups = [
    {
      group: 'Operations',
      items: [
        { id: 'OVERVIEW', label: 'Executive Overview', icon: BarChart3 },
        { id: 'APPROVALS', label: 'Approvals Queue', icon: ShieldAlert, badge: pendingApprovals.totalPending },
        { id: 'BOOKINGS', label: 'Live Bookings', icon: Calendar, count: allBookings.length },
        { id: 'TICKETS', label: 'Support Tickets', icon: Users, count: supportTickets.length },
      ],
    },
    {
      group: 'Supply & Inventory',
      items: [
        { id: 'PROPERTIES', label: 'Properties & Stays', icon: Hotel, count: allProperties.length },
        { id: 'FLEET', label: 'Cab Fleet', icon: Car, count: allVehicles.length },
        { id: 'BUSES', label: 'Bus Services', icon: Bus, count: allBuses.length },
      ],
    },
    {
      group: 'Growth & CMS',
      items: [
        { id: 'COUPONS', label: 'Promotions & Coupons', icon: Tag, count: coupons.length },
        { id: 'SITE_CONFIG', label: 'Website Controls', icon: Sliders },
      ],
    },
  ];

  const activeNavTitle =
    navGroups.flatMap((g) => g.items).find((i) => i.id === activeTab)?.label || 'Executive Overview';

  const SidebarNavContent = () => (
    <div className="flex flex-col h-full justify-between">
      <div>
        <div className="flex items-center justify-between px-5 h-16 border-b border-white/10">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-[#C25E34] to-[#E07A4F] flex items-center justify-center shadow-md">
              <ShieldCheck className="h-5 w-5 text-white" />
            </div>
            <div>
              <span className="text-base font-black tracking-tight text-white block leading-none">
                Wander<span className="text-[#E07A4F]">Stay</span>
              </span>
              <span className="text-[10px] font-bold uppercase tracking-widest text-stone-400">
                Super Admin
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setIsMobileSidebarOpen(false)}
            aria-label="Close navigation menu"
            className="lg:hidden p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="Admin sections" className="p-4 space-y-6">
          {navGroups.map((group) => (
            <div key={group.group} className="space-y-1">
              <span className="px-3 text-[10px] font-bold uppercase tracking-widest text-stone-400 block mb-2">
                {group.group}
              </span>
              {group.items.map((item: any) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setIsMobileSidebarOpen(false);
                    }}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#C25E34] text-white shadow-sm font-bold'
                        : 'text-stone-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-white' : 'text-stone-400'}`} />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {typeof item.badge === 'number' && item.badge > 0 && (
                      <span className="bg-amber-400 text-stone-950 px-1.5 py-0.5 rounded-full text-[10px] font-black shrink-0">
                        {item.badge}
                      </span>
                    )}
                    {typeof item.count === 'number' && (
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                        isActive ? 'bg-white/20 text-white' : 'bg-white/10 text-stone-300'
                      }`}>
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
      </div>

      <div className="p-4 border-t border-white/10 space-y-3">
        <div className="flex items-center gap-2.5 px-2">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shrink-0" />
          <div className="min-w-0">
            <p className="text-xs font-bold text-white truncate">Chief Operations Officer</p>
            <p className="text-[10px] text-stone-400 truncate">{email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-white/10 hover:bg-rose-600 px-3 py-2 text-xs font-bold text-white transition-colors cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F6FA] text-[#0F172A] flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-[#1A1615] text-white sticky top-0 h-screen overflow-y-auto border-r border-stone-800">
        <SidebarNavContent />
      </aside>

      {/* Mobile Sidebar Drawer */}
      {isMobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setIsMobileSidebarOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-[#1A1615] text-white h-full overflow-y-auto shadow-2xl">
            <SidebarNavContent />
          </aside>
        </div>
      )}

      {/* Right Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Slim Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-extrabold text-[#0F172A] truncate">
                {activeNavTitle}
              </h1>
              <p className="text-[11px] text-slate-500 hidden sm:block">
                Executive Operations, Inventory &amp; Live Storefront Controls
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-xs shrink-0">
            <button
              type="button"
              onClick={() => loadAllAdminData()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-2 font-bold text-slate-700 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 text-[#C25E34] ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 px-3.5 py-2 font-bold text-white transition-colors"
            >
              <span>Live Website</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </header>

        {/* Main Container */}
        <main className="mx-auto max-w-6xl w-full px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        {/* Action Feedback Banner */}
        {actionFeedback && (
          <div role="status" className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-2xl flex items-center gap-3 shadow-xs">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
            <p className="text-xs font-bold">{actionFeedback}</p>
          </div>
        )}

        {/* Quick Actions Strip on Overview */}
        {activeTab === 'OVERVIEW' && (
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Quick Actions
            </span>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => setActiveTab('APPROVALS')}
                className="px-3.5 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 font-bold hover:bg-amber-100 cursor-pointer"
              >
                Approvals ({pendingApprovals.totalPending})
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('BUSES');
                  setIsCreateBusOpen(true);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-slate-100 text-slate-800 font-bold hover:bg-slate-200 cursor-pointer"
              >
                + Add Bus Route
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('COUPONS');
                  setIsCreateCouponOpen(true);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-slate-100 text-slate-800 font-bold hover:bg-slate-200 cursor-pointer"
              >
                + Launch Coupon
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('SITE_CONFIG')}
                className="px-3.5 py-1.5 rounded-xl bg-[#C25E34] text-white font-bold hover:bg-[#A84A24] cursor-pointer"
              >
                Website Controls
              </button>
            </div>
          </div>
        )}

        {/* TAB 1: EXECUTIVE OVERVIEW */}
        {activeTab === 'OVERVIEW' && (
          <div className="space-y-8">
            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-2xs hover:shadow-md transition-shadow relative overflow-hidden">
                <div className="flex items-center justify-between text-xs text-slate-500 font-bold mb-2">
                  <span>Gross Merchandise Value</span>
                  <div className="h-8 w-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                    <TrendingUp className="h-4 w-4" />
                  </div>
                </div>
                <div className="text-3xl font-black text-[#0F172A] tabular-nums">
                  ₹{((overview?.metrics?.gmv ?? allBookings.reduce((s, b) => s + Number(b.totalPayable || 0), 0)) || 0).toLocaleString('en-IN')}
                </div>
                <span className="text-[11px] text-emerald-700 font-semibold mt-1.5 block">
                  {allBookings.length} total transactions across services
                </span>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-2xs hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between text-xs text-slate-500 font-bold mb-2">
                  <span>Platform Commission (15%)</span>
                  <div className="h-8 w-8 rounded-xl bg-orange-50 text-[#C25E34] flex items-center justify-center">
                    <CreditCard className="h-4 w-4" />
                  </div>
                </div>
                <div className="text-3xl font-black text-[#C25E34] tabular-nums">
                  ₹{((overview?.metrics?.platformCommission ?? Math.round(allBookings.reduce((s, b) => s + Number(b.totalPayable || 0), 0) * 0.15)) || 0).toLocaleString('en-IN')}
                </div>
                <span className="text-[11px] text-[#C25E34] font-semibold mt-1.5 block">Net marketplace take rate</span>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-2xs hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between text-xs text-slate-500 font-bold mb-2">
                  <span>Stays &amp; Fleet Supply</span>
                  <div className="h-8 w-8 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
                    <Hotel className="h-4 w-4" />
                  </div>
                </div>
                <div className="text-3xl font-black text-[#0F172A] tabular-nums">
                  {allProperties.length} <span className="text-base font-bold text-slate-400">/ {allVehicles.length} Cabs</span>
                </div>
                <span className="text-[11px] text-slate-600 font-semibold mt-1.5 block">
                  {allProperties.filter((p) => p.status === 'ACTIVE').length} Active stays · {allVehicles.filter((v) => v.status === 'ACTIVE').length} Active cabs
                </span>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-2xs hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between text-xs text-slate-500 font-bold mb-2">
                  <span>Intercity Bus Network</span>
                  <div className="h-8 w-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                    <Bus className="h-4 w-4" />
                  </div>
                </div>
                <div className="text-3xl font-black text-[#0F172A] tabular-nums">
                  {allBuses.length} Coaches
                </div>
                <span className="text-[11px] text-purple-700 font-semibold mt-1.5 block">
                  {allBuses.filter((b) => b.status === 'ACTIVE').length} Active routes scheduled
                </span>
              </div>
            </div>

            {/* Graphical Revenue & Booking Category Mix */}
            {(() => {
              const catStats = [
                {
                  key: 'HOTEL',
                  label: 'Hotels & Stays',
                  color: 'bg-sky-500',
                  pill: 'bg-sky-50 text-sky-700 border-sky-200',
                  count: allBookings.filter((b) => b.category === 'HOTEL').length,
                  revenue: allBookings.filter((b) => b.category === 'HOTEL').reduce((s, b) => s + Number(b.totalPayable || 0), 0),
                },
                {
                  key: 'CAB',
                  label: 'Outstation Cabs',
                  color: 'bg-amber-500',
                  pill: 'bg-amber-50 text-amber-800 border-amber-200',
                  count: allBookings.filter((b) => b.category === 'CAB').length,
                  revenue: allBookings.filter((b) => b.category === 'CAB').reduce((s, b) => s + Number(b.totalPayable || 0), 0),
                },
                {
                  key: 'BUS',
                  label: 'Intercity Buses',
                  color: 'bg-purple-500',
                  pill: 'bg-purple-50 text-purple-700 border-purple-200',
                  count: allBookings.filter((b) => b.category === 'BUS').length,
                  revenue: allBookings.filter((b) => b.category === 'BUS').reduce((s, b) => s + Number(b.totalPayable || 0), 0),
                },
              ];
              const totalRev = Math.max(1, catStats.reduce((s, c) => s + c.revenue, 0));
              return (
                <div className="rounded-2xl bg-white border border-slate-200/90 p-6 shadow-2xs space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-extrabold text-[#0F172A] flex items-center gap-2">
                        <BarChart3 className="h-4 w-4 text-[#C25E34]" />
                        <span>Revenue &amp; Booking Mix by Vertical</span>
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Live GMV contribution across Hotels, Cabs, and Intercity Buses
                      </p>
                    </div>
                    <span className="text-xs font-bold text-slate-600 tabular-nums">
                      Total Tracked: ₹{catStats.reduce((s, c) => s + c.revenue, 0).toLocaleString('en-IN')}
                    </span>
                  </div>

                  {/* Stacked Horizontal Mix Bar */}
                  <div className="h-3.5 w-full rounded-full bg-slate-100 overflow-hidden flex">
                    {catStats.map((c) => {
                      const pct = Math.round((c.revenue / totalRev) * 100);
                      if (pct <= 0) return null;
                      return (
                        <div
                          key={c.key}
                          style={{ width: `${pct}%` }}
                          className={`${c.color} h-full transition-all duration-500`}
                          title={`${c.label}: ${pct}%`}
                        />
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {catStats.map((c) => {
                      const pct = allBookings.length > 0 ? Math.round((c.revenue / totalRev) * 100) : 0;
                      return (
                        <div key={c.key} className="rounded-2xl bg-slate-50/80 border border-slate-200/80 p-4 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${c.pill}`}>
                              {c.label}
                            </span>
                            <span className="text-xs font-extrabold text-slate-700 tabular-nums">{pct}%</span>
                          </div>
                          <div className="text-xl font-black text-[#0F172A] tabular-nums">
                            ₹{c.revenue.toLocaleString('en-IN')}
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                            <div style={{ width: `${pct}%` }} className={`h-full ${c.color} rounded-full`} />
                          </div>
                          <span className="text-[11px] text-slate-500 font-semibold block">
                            {c.count} {c.count === 1 ? 'booking' : 'bookings'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* Quality Inspection Action Card */}
            {pendingApprovals.totalPending > 0 && (
              <div className="rounded-3xl bg-gradient-to-r from-[#C25E34] via-[#0084FF] to-[#0F172A] p-6 text-white shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400 animate-ping"></span>
                    <h3 className="text-base font-bold font-sans font-black">
                      {pendingApprovals.totalPending} New Supplier Listings Awaiting Quality Approval
                    </h3>
                  </div>
                  <p className="text-xs text-[#F4F6F8]/80">
                    Hotels, homestays, and cab operators have submitted inventory. Review their amenities, pricing, and licenses before releasing them live.
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab('APPROVALS')}
                  className="rounded-xl bg-white text-[#0F172A] px-5 py-2.5 text-xs font-black shadow-md hover:bg-[#F4F6F8] transition-colors shrink-0 cursor-pointer"
                >
                  Inspect &amp; Approve Listings &rarr;
                </button>
              </div>
            )}

            {/* Inventory Breakdown by Category with Visual Progress Bars */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-2xl bg-white border border-slate-200/90 p-6 shadow-2xs space-y-4">
                <h3 className="text-sm font-extrabold text-[#0F172A] flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-[#C25E34]" />
                  <span>Stays Breakdown by Property Type</span>
                </h3>
                <div className="space-y-3 text-xs">
                  {[
                    { label: 'Hotels', count: allProperties.filter((p) => p.propertyType === 'HOTEL').length, bar: 'bg-[#C25E34]' },
                    { label: 'Resorts & Spas', count: allProperties.filter((p) => p.propertyType === 'RESORT').length, bar: 'bg-sky-500' },
                    { label: 'Homestays', count: allProperties.filter((p) => p.propertyType === 'HOMESTAY').length, bar: 'bg-emerald-500' },
                    { label: 'Luxury Villas', count: allProperties.filter((p) => p.propertyType === 'VILLA').length, bar: 'bg-amber-500' },
                  ].map((item) => {
                    const total = Math.max(1, allProperties.length);
                    const pct = Math.round((item.count / total) * 100);
                    return (
                      <div key={item.label} className="space-y-1">
                        <div className="flex justify-between font-semibold">
                          <span className="text-slate-600">{item.label}</span>
                          <span className="font-bold text-[#0F172A] tabular-nums">{item.count} ({pct}%)</span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div style={{ width: `${pct}%` }} className={`h-full ${item.bar} rounded-full`} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200/90 p-6 shadow-2xs space-y-4">
                <h3 className="text-sm font-extrabold text-[#0F172A] flex items-center gap-2">
                  <Car className="h-4 w-4 text-[#C25E34]" />
                  <span>Fleet Breakdown by Vehicle Class</span>
                </h3>
                <div className="space-y-3 text-xs">
                  {[
                    { label: 'Sedan (Dzire / Etios)', count: allVehicles.filter((v) => v.category === 'SEDAN').length, bar: 'bg-[#C25E34]' },
                    { label: 'SUV / Innova Crysta', count: allVehicles.filter((v) => v.category === 'SUV' || v.category === 'INNOVA_CRYSTA').length, bar: 'bg-amber-500' },
                    { label: 'Luxury (Mercedes / Audi)', count: allVehicles.filter((v) => v.category === 'LUXURY_MERCEDES' || v.category === 'LUXURY').length, bar: 'bg-purple-500' },
                    { label: 'Hatchback / City', count: allVehicles.filter((v) => v.category === 'HATCHBACK').length, bar: 'bg-sky-500' },
                  ].map((item) => {
                    const total = Math.max(1, allVehicles.length);
                    const pct = Math.round((item.count / total) * 100);
                    return (
                      <div key={item.label} className="space-y-1">
                        <div className="flex justify-between font-semibold">
                          <span className="text-slate-600">{item.label}</span>
                          <span className="font-bold text-[#0F172A] tabular-nums">{item.count} ({pct}%)</span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div style={{ width: `${pct}%` }} className={`h-full ${item.bar} rounded-full`} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PENDING APPROVALS QUEUE */}
        {activeTab === 'APPROVALS' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-black font-sans font-black text-[#0F172A]">Pending Supplier Quality Approvals</h2>
                <p className="text-xs text-gray-600">Review supplier inventory before making it live to public guests.</p>
              </div>
              <button
                onClick={loadAllAdminData}
                className="px-3 py-1.5 rounded-lg border border-[#94A3B8] text-xs font-bold text-[#0F172A] hover:bg-white"
              >
                Refresh Queue
              </button>
            </div>

            {pendingApprovals.totalPending === 0 ? (
              <div className="rounded-3xl bg-white border border-[#94A3B8]/40 p-12 text-center">
                <CheckCircle2 className="h-12 w-12 text-amber-500 mx-auto mb-3" />
                <h3 className="text-base font-bold font-sans font-black text-[#0F172A]">All Caught Up!</h3>
                <p className="text-xs text-gray-500 mt-1 max-w-md mx-auto">
                  There are no pending property or vehicle submissions awaiting review. Any new submission from the Partner or Operator extranet will instantly appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Pending Properties */}
                {pendingApprovals.properties.length > 0 && (
                  <div className="rounded-3xl bg-white border border-[#94A3B8]/40 overflow-hidden shadow-sm">
                    <div className="p-4 bg-[#0F172A] text-white flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Hotel className="h-4 w-4 text-[#C25E34]" />
                        <h3 className="text-xs font-bold uppercase tracking-wider">
                          Properties Awaiting Sign-off ({pendingApprovals.properties.length})
                        </h3>
                      </div>
                    </div>

                    <div className="divide-y divide-[#94A3B8]/20">
                      {pendingApprovals.properties.map((prop) => (
                        <div key={prop.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                          <div className="flex items-start gap-4">
                            <img
                              src={prop.imageUrl || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=300'}
                              alt={prop.name}
                              className="h-20 w-24 rounded-2xl object-cover shrink-0 border border-[#94A3B8]/30"
                            />
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="px-2 py-0.5 rounded bg-orange-50 text-[#C25E34] border border-orange-200 text-[10px] font-black uppercase">
                                  {prop.propertyType}
                                </span>
                                <span className="text-xs font-bold text-gray-500">{prop.city}</span>
                                <span className="text-amber-500 text-xs font-bold">★ {prop.starRating || 5}</span>
                              </div>
                              <h4 className="text-sm font-bold text-[#0F172A] mt-1 font-sans font-black">{prop.name}</h4>
                              <p className="text-xs text-gray-500 line-clamp-1 mt-0.5">{prop.address}</p>
                              <div className="flex items-center gap-3 mt-2 text-[11px] text-gray-600">
                                <span>Supplier: <strong className="text-[#0F172A]">{prop.partnerName || 'Independent Host'}</strong></span>
                                <span>•</span>
                                <span>Rate: <strong className="text-[#C25E34]">₹{prop.discountedPrice || prop.basePrice}/night</strong></span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              onClick={() => handleDecision('PROPERTY', prop.id, 'APPROVE')}
                              className="px-4 py-2 bg-amber-500 hover:bg-stone-700 text-white rounded-xl text-xs font-bold shadow-sm transition-colors cursor-pointer flex items-center gap-1.5"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                              <span>Approve &amp; Launch Live</span>
                            </button>
                            <button
                              onClick={() => handleDecision('PROPERTY', prop.id, 'REJECT')}
                              className="px-3 py-2 bg-red-100 hover:bg-red-200 text-red-700 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
                            >
                              <XCircle className="h-4 w-4" />
                              <span>Reject</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Pending Vehicles */}
                {pendingApprovals.vehicles.length > 0 && (
                  <div className="rounded-3xl bg-white border border-[#94A3B8]/40 overflow-hidden shadow-sm">
                    <div className="p-4 bg-[#0F172A] text-white flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Car className="h-4 w-4 text-[#C25E34]" />
                        <h3 className="text-xs font-bold uppercase tracking-wider">
                          Commercial Cabs Awaiting Sign-off ({pendingApprovals.vehicles.length})
                        </h3>
                      </div>
                    </div>

                    <div className="divide-y divide-[#94A3B8]/20">
                      {pendingApprovals.vehicles.map((veh) => (
                        <div key={veh.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                          <div className="flex items-start gap-4">
                            <img
                              src={veh.imageUrl || 'https://images.unsplash.com/photo-1550355291-bbee04a92027?w=300'}
                              alt={veh.name}
                              className="h-20 w-24 rounded-2xl object-cover shrink-0 border border-[#94A3B8]/30"
                            />
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-black uppercase">
                                  {veh.category}
                                </span>
                                <span className="text-xs font-bold font-mono text-gray-700 bg-gray-100 px-1.5 py-0.2 rounded">
                                  {veh.registrationNumber}
                                </span>
                              </div>
                              <h4 className="text-sm font-bold text-[#0F172A] mt-1 font-sans font-black">{veh.name}</h4>
                              <p className="text-xs text-gray-500 mt-0.5">Assigned Chauffeur: {veh.driverName} ({veh.driverPhone})</p>
                              <div className="flex items-center gap-3 mt-2 text-[11px] text-gray-600">
                                <span>Operator: <strong className="text-[#0F172A]">{veh.operatorName}</strong></span>
                                <span>•</span>
                                <span>Base Rate: <strong className="text-[#C25E34]">₹{veh.baseFarePerKm}/km</strong></span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              onClick={() => handleDecision('VEHICLE', veh.id, 'APPROVE')}
                              className="px-4 py-2 bg-amber-500 hover:bg-stone-700 text-white rounded-xl text-xs font-bold shadow-sm transition-colors cursor-pointer flex items-center gap-1.5"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                              <span>Approve Chauffeur</span>
                            </button>
                            <button
                              onClick={() => handleDecision('VEHICLE', veh.id, 'REJECT')}
                              className="px-3 py-2 bg-red-100 hover:bg-red-200 text-red-700 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
                            >
                              <XCircle className="h-4 w-4" />
                              <span>Reject</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: PROPERTIES & STAYS MASTER CATALOG */}
        {activeTab === 'PROPERTIES' && (
          <div className="rounded-3xl bg-white border border-[#94A3B8]/40 overflow-hidden shadow-sm">
            <div className="p-5 border-b border-[#94A3B8]/30 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold font-sans font-black text-[#0F172A]">Marketplace Accommodations Catalog</h2>
                <p className="text-xs text-gray-500">Enable, suspend, or audit all live and pending properties.</p>
              </div>
              <span className="text-xs font-bold text-[#C25E34]">{allProperties.length} Total Registered</span>
            </div>

            <div className="overflow-x-auto text-xs">
              <table className="w-full text-left">
                <thead className="bg-[#F4F6F8] text-gray-700 uppercase tracking-wider text-[10px] border-b border-[#94A3B8]/30">
                  <tr>
                    <th className="p-3.5">Property Details</th>
                    <th className="p-3.5">Type &amp; Rating</th>
                    <th className="p-3.5">City</th>
                    <th className="p-3.5">Price / Night</th>
                    <th className="p-3.5">Supplier / Partner</th>
                    <th className="p-3.5">Marketplace Status</th>
                    <th className="p-3.5 text-right">Switch Live Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#94A3B8]/20">
                  {allProperties.map((p) => (
                    <tr key={p.id} className="hover:bg-[#F4F6F8]/50 transition-colors">
                      <td className="p-3.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.imageUrl || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=100'}
                            alt={p.name}
                            className="h-10 w-12 rounded-lg object-cover"
                          />
                          <div>
                            <strong className="text-[#0F172A] block font-sans font-black text-sm">{p.name}</strong>
                            <span className="text-[10px] text-gray-400 font-mono">ID: {p.id}</span>
                          </div>
                        </div>
                      </td>
                      <td className="p-3.5">
                        <span className="px-2 py-0.5 rounded bg-orange-50 text-[#C25E34] border border-orange-200 font-bold text-[10px] block w-fit mb-0.5">
                          {p.propertyType || 'HOTEL'}
                        </span>
                        <span className="text-amber-600 font-bold">★ {p.starRating || 5}.0</span>
                      </td>
                      <td className="p-3.5 font-semibold text-[#0F172A]">{p.city}</td>
                      <td className="p-3.5 font-bold text-[#C25E34]">₹{p.discountedPrice || p.basePrice}</td>
                      <td className="p-3.5 text-gray-600 font-medium">{p.partnerName || 'WanderStay Direct'}</td>
                      <td className="p-3.5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            p.status === 'ACTIVE'
                              ? 'bg-stone-200 text-stone-800'
                              : p.status === 'PENDING_APPROVAL'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {p.status || 'ACTIVE'}
                        </span>
                      </td>
                      <td className="p-3.5 text-right space-x-2">
                        <button
                          type="button"
                          onClick={async () => {
                            const url = prompt(`Enter new image URL for ${p.name}:`, p.imageUrl || '');
                            if (!url || !url.trim()) return;
                            try {
                              await apiClient.updateAdminPropertyImage(p.id, url.trim());
                              setAllProperties((prev) =>
                                prev.map((item) => (item.id === p.id ? { ...item, imageUrl: url.trim() } : item))
                              );
                              setActionFeedback(`Updated image for ${p.name}`);
                              setTimeout(() => setActionFeedback(null), 3500);
                            } catch (err: any) {
                              alert(err?.message || 'Failed to update property image');
                            }
                          }}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 cursor-pointer"
                        >
                          Edit Image
                        </button>
                        <button
                          onClick={() => handleToggleProperty(p.id)}
                          className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                            p.status === 'ACTIVE'
                              ? 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200'
                              : 'bg-stone-100 text-stone-700 hover:bg-stone-200 border border-stone-200'
                          }`}
                        >
                          {p.status === 'ACTIVE' ? 'Suspend from Search' : 'Activate Live'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: FLEET CATALOG */}
        {activeTab === 'FLEET' && (
          <div className="rounded-3xl bg-white border border-[#94A3B8]/40 overflow-hidden shadow-sm">
            <div className="p-5 border-b border-[#94A3B8]/30 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold font-sans font-black text-[#0F172A]">Commercial Cab Fleet Catalog</h2>
                <p className="text-xs text-gray-500">Monitor vehicle readiness, chauffeur details, and rates.</p>
              </div>
              <span className="text-xs font-bold text-[#C25E34]">{allVehicles.length} Total Vehicles</span>
            </div>

            <div className="overflow-x-auto text-xs">
              <table className="w-full text-left">
                <thead className="bg-[#F4F6F8] text-gray-700 uppercase tracking-wider text-[10px] border-b border-[#94A3B8]/30">
                  <tr>
                    <th className="p-3.5">Vehicle Model</th>
                    <th className="p-3.5">Registration</th>
                    <th className="p-3.5">Chauffeur</th>
                    <th className="p-3.5">Per-Km Base Rate</th>
                    <th className="p-3.5">Fleet Operator</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 text-right">Toggle Active</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#94A3B8]/20">
                  {allVehicles.map((v) => (
                    <tr key={v.id} className="hover:bg-[#F4F6F8]/50 transition-colors">
                      <td className="p-3.5">
                        <strong className="text-[#0F172A] block font-sans font-black text-sm">{v.name}</strong>
                        <span className="text-[10px] text-gray-400 font-mono">Category: {v.category}</span>
                      </td>
                      <td className="p-3.5 font-mono font-bold text-gray-700">{v.registrationNumber}</td>
                      <td className="p-3.5">
                        <strong className="text-[#0F172A] block">{v.driverName}</strong>
                        <span className="text-[10px] text-gray-500">{v.driverPhone}</span>
                      </td>
                      <td className="p-3.5 font-bold text-[#C25E34]">₹{v.baseFarePerKm}/km</td>
                      <td className="p-3.5 text-gray-600 font-medium">{v.operatorName}</td>
                      <td className="p-3.5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            v.status === 'ACTIVE'
                              ? 'bg-stone-200 text-stone-800'
                              : v.status === 'PENDING_APPROVAL'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {v.status}
                        </span>
                      </td>
                      <td className="p-3.5 text-right space-x-2">
                        <button
                          type="button"
                          onClick={async () => {
                            const url = prompt(`Enter new image URL for ${v.name}:`, v.imageUrl || '');
                            if (!url || !url.trim()) return;
                            try {
                              await apiClient.updateAdminVehicleImage(v.id, url.trim());
                              setAllVehicles((prev) =>
                                prev.map((item) => (item.id === v.id ? { ...item, imageUrl: url.trim() } : item))
                              );
                              setActionFeedback(`Updated image for ${v.name}`);
                              setTimeout(() => setActionFeedback(null), 3500);
                            } catch (err: any) {
                              alert(err?.message || 'Failed to update vehicle image');
                            }
                          }}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 cursor-pointer"
                        >
                          Edit Image
                        </button>
                        <button
                          onClick={() => handleToggleVehicle(v.id)}
                          className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                            v.status === 'ACTIVE'
                              ? 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200'
                              : 'bg-stone-100 text-stone-700 hover:bg-stone-200 border border-stone-200'
                          }`}
                        >
                          {v.status === 'ACTIVE' ? 'Suspend Vehicle' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 5: LIVE BOOKINGS */}
        {activeTab === 'BOOKINGS' && (
          <div className="rounded-2xl bg-white border border-slate-200/90 overflow-hidden shadow-2xs">
            <div className="p-5 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-extrabold text-[#0F172A]">Marketplace Booking Stream</h2>
                <p className="text-xs text-slate-500">Real-time ledger of transactions across hotels, cabs, and buses.</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {(['ALL', 'HOTEL', 'CAB', 'BUS'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setBookingCategoryFilter(cat)}
                    className={`px-3 py-1.5 rounded-full font-bold transition-colors cursor-pointer ${
                      bookingCategoryFilter === cat
                        ? 'bg-[#C25E34] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {cat === 'ALL' ? `All (${allBookings.length})` : cat}
                  </button>
                ))}
                <input
                  type="search"
                  value={bookingSearch}
                  onChange={(e) => setBookingSearch(e.target.value)}
                  placeholder="Search ref, guest, property..."
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium focus:border-[#C25E34] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="overflow-x-auto text-xs">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-slate-600 uppercase tracking-wider text-[10px] border-b border-slate-200">
                  <tr>
                    <th className="p-3.5">Booking Ref</th>
                    <th className="p-3.5">Type</th>
                    <th className="p-3.5">Guest / Passenger</th>
                    <th className="p-3.5">Service Details</th>
                    <th className="p-3.5">Total Paid</th>
                    <th className="p-3.5">Platform Commission</th>
                    <th className="p-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {allBookings
                    .filter((b) => bookingCategoryFilter === 'ALL' || b.category === bookingCategoryFilter)
                    .filter((b) => {
                      if (!bookingSearch.trim()) return true;
                      const q = bookingSearch.toLowerCase();
                      return (
                        String(b.bookingReference || '').toLowerCase().includes(q) ||
                        String(b.leadGuestName || b.passengerName || '').toLowerCase().includes(q) ||
                        String(b.hotelName || b.cabName || b.operatorName || '').toLowerCase().includes(q)
                      );
                    })
                    .map((b) => {
                      const catBadge =
                        b.category === 'HOTEL'
                          ? 'bg-sky-50 text-sky-700 border-sky-200'
                          : b.category === 'CAB'
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-purple-50 text-purple-700 border-purple-200';
                      const statusBadge =
                        b.status === 'CONFIRMED'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : b.status === 'COMPLETED'
                          ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                          : b.status === 'CANCELLED'
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : 'bg-slate-100 text-slate-700 border-slate-200';
                      return (
                        <tr key={b.bookingReference} className="hover:bg-slate-50/80 transition-colors">
                          <td className="p-3.5 font-mono font-bold text-[#0F172A]">{b.bookingReference}</td>
                          <td className="p-3.5">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border font-bold text-[10px] uppercase ${catBadge}`}>
                              {b.category === 'HOTEL' ? <Hotel className="h-3 w-3" /> : b.category === 'CAB' ? <Car className="h-3 w-3" /> : <Bus className="h-3 w-3" />}
                              <span>{b.category}</span>
                            </span>
                          </td>
                          <td className="p-3.5 font-semibold text-[#0F172A]">{b.leadGuestName || b.passengerName || 'Verified Guest'}</td>
                          <td className="p-3.5">
                            <strong className="block text-[#0F172A]">{b.hotelName || b.cabName || b.operatorName || 'Service'}</strong>
                            <span className="text-[10px] text-slate-500">
                              {b.category === 'HOTEL' ? `${b.checkInDate} to ${b.checkOutDate}` : `${b.fromCity || b.sourceCity} → ${b.toCity || b.destinationCity}`}
                            </span>
                          </td>
                          <td className="p-3.5 font-bold text-[#0F172A] tabular-nums">₹{Number(b.totalPayable).toLocaleString('en-IN')}</td>
                          <td className="p-3.5 font-bold text-[#C25E34] tabular-nums">
                            ₹{Math.round(Number(b.totalPayable) * 0.15).toLocaleString('en-IN')} (15%)
                          </td>
                          <td className="p-3.5">
                            <span className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold uppercase ${statusBadge}`}>
                              {b.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 6: CAMPAIGNS & COUPON GOVERNANCE (MMT Parity) */}
        {activeTab === 'COUPONS' && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl p-6 border border-[#94A3B8]/40 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#C25E34] block">
                  Promotions Engine • MakeMyTrip Parity
                </span>
                <h2 className="text-xl font-bold font-black text-[#0F172A]">
                  Marketing Campaigns &amp; Promo Codes
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Launch instant bank discounts, seasonal sales, and category-specific checkout vouchers
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsCreateCouponOpen(true)}
                className="btn-search-gradient px-4 py-2 text-xs font-bold text-white rounded-full shadow-md flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
              >
                <Plus className="h-4 w-4" />
                <span>Create New Campaign</span>
              </button>
            </div>

            {/* Coupons Table */}
            <div className="rounded-3xl bg-white border border-[#94A3B8]/40 overflow-hidden shadow-sm">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F4F6F8] text-gray-700 uppercase tracking-wider text-[10px] border-b border-[#94A3B8]/30">
                  <tr>
                    <th className="p-3.5">Coupon Code</th>
                    <th className="p-3.5">Campaign Title</th>
                    <th className="p-3.5">Applicable Service</th>
                    <th className="p-3.5">Discount Offer</th>
                    <th className="p-3.5">Min Booking Value</th>
                    <th className="p-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#94A3B8]/20">
                  {coupons.map((c) => (
                    <tr key={c.code} className="hover:bg-[#F4F6F8]/50 transition-colors">
                      <td className="p-3.5">
                        <span className="font-mono font-black text-sm text-[#C25E34] bg-[#EFF6FF] px-2.5 py-1 rounded-lg border border-[#94A3B8]/40">
                          {c.code}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <strong className="block text-[#0F172A]">{c.title}</strong>
                        <span className="text-[10px] text-gray-500">{c.description || 'Public traveler promotion'}</span>
                      </td>
                      <td className="p-3.5">
                        <span className="px-2 py-0.5 rounded bg-[#0F172A] text-white font-bold text-[10px] uppercase">
                          {c.category || 'ALL'}
                        </span>
                      </td>
                      <td className="p-3.5 font-bold text-stone-700">
                        {c.discountType === 'PERCENT' ? `${c.discountValue}% OFF` : `₹${Number(c.discountValue).toLocaleString('en-IN')} FLAT OFF`}
                      </td>
                      <td className="p-3.5 text-gray-600">
                        ₹{Number(c.minBookingAmount || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="p-3.5">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-stone-200 text-stone-800">
                          {c.isActive ? 'ACTIVE' : 'EXPIRED'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}


        {/* CREATE BUS MODAL */}
        {isCreateBusOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
            <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-gray-200">
              <div className="flex items-center justify-between pb-3 border-b border-gray-200 mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-[#C25E34]/10 text-[#C25E34] flex items-center justify-center">
                    <Bus className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-gray-900">Add New Bus Service</h3>
                    <p className="text-[11px] text-gray-500">Deploy an intercity bus route to customer app &amp; site</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsCreateBusOpen(false)}
                  className="p-1.5 rounded-full hover:bg-gray-100 text-gray-500 cursor-pointer"
                >
                  <XCircle className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateBus} className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Bus Operator Brand Name</label>
                  <input
                    type="text"
                    required
                    value={newBus.operatorName}
                    onChange={(e) => setNewBus({ ...newBus, operatorName: e.target.value })}
                    placeholder="e.g. Zingbus Plus Luxury, IntrCity SmartBus"
                    className="w-full rounded-xl border border-gray-300 p-2.5 font-bold focus:border-[#C25E34] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">From City (Origin)</label>
                    <input
                      type="text"
                      required
                      value={newBus.fromCity}
                      onChange={(e) => setNewBus({ ...newBus, fromCity: e.target.value })}
                      placeholder="e.g. New Delhi"
                      className="w-full rounded-xl border border-gray-300 p-2.5 font-bold focus:border-[#C25E34] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">To City (Destination)</label>
                    <input
                      type="text"
                      required
                      value={newBus.toCity}
                      onChange={(e) => setNewBus({ ...newBus, toCity: e.target.value })}
                      placeholder="e.g. Manali"
                      className="w-full rounded-xl border border-gray-300 p-2.5 font-bold focus:border-[#C25E34] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Coach / Chassis Type</label>
                  <select
                    value={newBus.busType}
                    onChange={(e) => setNewBus({ ...newBus, busType: e.target.value })}
                    className="w-full rounded-xl border border-gray-300 p-2.5 font-bold bg-[#F8FAFC] focus:border-[#C25E34] focus:outline-none"
                  >
                    <option value="BharatBenz AC Sleeper (2+1)">BharatBenz AC Sleeper (2+1)</option>
                    <option value="Volvo 9600 Multi-Axle AC Sleeper">Volvo 9600 Multi-Axle AC Sleeper</option>
                    <option value="Scania High-Deck AC Sleeper (2+1)">Scania High-Deck AC Sleeper (2+1)</option>
                    <option value="Volvo B11R AC Semi-Sleeper (2+2)">Volvo B11R AC Semi-Sleeper (2+2)</option>
                    <option value="Irizar i6 AC Luxury Sleeper">Irizar i6 AC Luxury Sleeper</option>
                  </select>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Departure</label>
                    <input
                      type="text"
                      required
                      value={newBus.departureTime}
                      onChange={(e) => setNewBus({ ...newBus, departureTime: e.target.value })}
                      placeholder="08:30 PM"
                      className="w-full rounded-xl border border-gray-300 p-2.5 font-bold focus:border-[#C25E34] focus:outline-none text-center"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Arrival</label>
                    <input
                      type="text"
                      required
                      value={newBus.arrivalTime}
                      onChange={(e) => setNewBus({ ...newBus, arrivalTime: e.target.value })}
                      placeholder="07:30 AM"
                      className="w-full rounded-xl border border-gray-300 p-2.5 font-bold focus:border-[#C25E34] focus:outline-none text-center"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Duration</label>
                    <input
                      type="text"
                      required
                      value={newBus.duration}
                      onChange={(e) => setNewBus({ ...newBus, duration: e.target.value })}
                      placeholder="11h 00m"
                      className="w-full rounded-xl border border-gray-300 p-2.5 font-bold focus:border-[#C25E34] focus:outline-none text-center"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">One-Way Fare (₹)</label>
                    <input
                      type="number"
                      required
                      value={newBus.fare}
                      onChange={(e) => setNewBus({ ...newBus, fare: Number(e.target.value) })}
                      className="w-full rounded-xl border border-gray-300 p-2.5 font-bold text-[#C25E34] focus:border-[#C25E34] focus:outline-none text-base"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Total Available Berths</label>
                    <input
                      type="number"
                      required
                      value={newBus.availableSeats}
                      onChange={(e) => setNewBus({ ...newBus, availableSeats: Number(e.target.value) })}
                      className="w-full rounded-xl border border-gray-300 p-2.5 font-bold focus:border-[#C25E34] focus:outline-none text-base"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Amenities (Comma separated)</label>
                  <input
                    type="text"
                    value={newBus.amenities}
                    onChange={(e) => setNewBus({ ...newBus, amenities: e.target.value })}
                    placeholder="Live Tracking, Clean Blanket, Charging Point, Free WiFi"
                    className="w-full rounded-xl border border-gray-300 p-2.5 text-xs focus:border-[#C25E34] focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={() => setIsCreateBusOpen(false)}
                    className="px-4 py-2 rounded-full border border-gray-300 font-bold text-gray-700 hover:bg-gray-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-search-gradient px-6 py-2 rounded-full font-bold uppercase tracking-wider text-white shadow-md cursor-pointer"
                  >
                    Publish Bus Route
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* CREATE COUPON MODAL */}
        {isCreateCouponOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
            <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl p-6 sm:p-8 space-y-6">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#C25E34] block">
                    CAMPAIGN BUILDER
                  </span>
                  <h3 className="text-xl font-bold font-black text-[#0F172A]">
                    Launch New Coupon Offer
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCreateCouponOpen(false)}
                  className="p-1.5 rounded-full hover:bg-neutral-100 cursor-pointer text-[#877B76]"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleCreateCoupon} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-[#877B76] mb-1">Coupon Code</label>
                  <input
                    type="text"
                    required
                    value={newCoupon.code}
                    onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })}
                    placeholder="e.g. FESTIVE2026"
                    className="w-full rounded-xl border border-[#CBD5E1] p-2.5 font-mono font-bold uppercase focus:border-[#C25E34] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#877B76] mb-1">Campaign Headline</label>
                  <input
                    type="text"
                    required
                    value={newCoupon.title}
                    onChange={(e) => setNewCoupon({ ...newCoupon, title: e.target.value })}
                    placeholder="e.g. Festival Season Luxury Pass"
                    className="w-full rounded-xl border border-[#CBD5E1] p-2.5 font-medium focus:border-[#C25E34] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-[#877B76] mb-1">Discount Type</label>
                    <select
                      value={newCoupon.discountType}
                      onChange={(e) => setNewCoupon({ ...newCoupon, discountType: e.target.value })}
                      className="w-full rounded-xl border border-[#CBD5E1] p-2.5 font-bold focus:border-[#C25E34] focus:outline-none bg-[#F8FAFC]"
                    >
                      <option value="FLAT">Flat ₹ Discount</option>
                      <option value="PERCENT">Percentage (%)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-[#877B76] mb-1">Discount Value</label>
                    <input
                      type="number"
                      required
                      value={newCoupon.discountValue}
                      onChange={(e) => setNewCoupon({ ...newCoupon, discountValue: Number(e.target.value) })}
                      className="w-full rounded-xl border border-[#CBD5E1] p-2.5 font-bold focus:border-[#C25E34] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-[#877B76] mb-1">Target Category</label>
                    <select
                      value={newCoupon.category}
                      onChange={(e) => setNewCoupon({ ...newCoupon, category: e.target.value })}
                      className="w-full rounded-xl border border-[#CBD5E1] p-2.5 font-bold focus:border-[#C25E34] focus:outline-none bg-[#F8FAFC]"
                    >
                      <option value="HOTEL">Hotels &amp; Stays Only</option>
                      <option value="CAB">Chauffeur Cabs Only</option>
                      <option value="ALL">All Categories</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-[#877B76] mb-1">Min Booking Value (₹)</label>
                    <input
                      type="number"
                      required
                      value={newCoupon.minBookingAmount}
                      onChange={(e) => setNewCoupon({ ...newCoupon, minBookingAmount: Number(e.target.value) })}
                      className="w-full rounded-xl border border-[#CBD5E1] p-2.5 font-bold focus:border-[#C25E34] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E2E8F0]">
                  <button
                    type="button"
                    onClick={() => setIsCreateCouponOpen(false)}
                    className="px-4 py-2 rounded-full border border-gray-300 font-bold text-gray-700 hover:bg-gray-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-search-gradient px-6 py-2 rounded-full font-bold uppercase tracking-wider text-white shadow-md cursor-pointer"
                  >
                    Launch Campaign
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
        {/* TAB 8: WEBSITE CONTROLS (DYNAMIC STOREFRONT CMS & FEATURE FLAGS) */}
        {activeTab === 'SITE_CONFIG' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-3xl border border-[#CBD5E1] p-6 shadow-sm">
              <div>
                <h2 className="text-xl font-black text-[#0F172A]">
                  Dynamic Website Controls &amp; Feature Flags
                </h2>
                <p className="text-xs text-[#64748B] mt-1">
                  Control which travel modules, home sections, announcement banners, and hero messaging appear live to travelers.
                </p>
              </div>
              <button
                type="button"
                disabled={savingSiteConfig}
                onClick={async () => {
                  setSavingSiteConfig(true);
                  try {
                    const res = await apiClient.updateAdminSiteConfig(siteConfig);
                    if (res?.data) setSiteConfig(res.data);
                    setActionFeedback(res?.message || 'Website controls published live!');
                    setTimeout(() => setActionFeedback(null), 4500);
                  } catch (err: any) {
                    setActionFeedback(err?.message || 'Failed to save website controls.');
                    setTimeout(() => setActionFeedback(null), 4500);
                  } finally {
                    setSavingSiteConfig(false);
                  }
                }}
                className="btn-search-gradient px-6 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider text-white shadow-md cursor-pointer disabled:opacity-50 shrink-0"
              >
                {savingSiteConfig ? 'Publishing...' : 'Save & Publish Controls'}
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Service Modules Visibility */}
              <div className="bg-white rounded-3xl border border-[#CBD5E1] p-6 shadow-sm space-y-4">
                <h3 className="text-base font-black text-[#0F172A] border-b border-slate-100 pb-3">
                  1. Core Service Modules (Header &amp; Hero Tabs)
                </h3>
                {[
                  { key: 'enableHotels', label: 'Hotels & Stays', desc: 'Show Stays navigation link, search tab, and hotel sections' },
                  { key: 'enableCabs', label: 'Outstation & Airport Cabs', desc: 'Show Cabs navigation link, search tab, and fleet showcase' },
                  { key: 'enableBuses', label: 'Intercity Buses', desc: 'Show Buses navigation link and hero search tab' },
                  { key: 'enableOffers', label: 'Offers & Coupons Page', desc: 'Show Offers navigation link and promo sections' },
                  { key: 'enableMyTrips', label: 'My Trips & Account Portal', desc: 'Show My Trips navigation link in header and footer' },
                ].map((item) => (
                  <label key={item.key} className="flex items-center justify-between gap-4 p-3 rounded-2xl border border-slate-200 hover:border-[#C25E34] cursor-pointer">
                    <div>
                      <strong className="text-sm text-[#0F172A] block">{item.label}</strong>
                      <span className="text-xs text-slate-500">{item.desc}</span>
                    </div>
                    <AdminSwitch
                      checked={Boolean(siteConfig[item.key])}
                      onChange={(val) => setSiteConfig({ ...siteConfig, [item.key]: val })}
                      label={item.label}
                    />
                  </label>
                ))}
              </div>

              {/* Home Page Sections Visibility */}
              <div className="bg-white rounded-3xl border border-[#CBD5E1] p-6 shadow-sm space-y-4">
                <h3 className="text-base font-black text-[#0F172A] border-b border-slate-100 pb-3">
                  2. Home Page Sections Visibility
                </h3>
                {[
                  { key: 'showPopularDestinations', label: 'Popular Destinations Grid', desc: 'Dynamic city tiles based on active partner properties' },
                  { key: 'showOffersSection', label: 'Offers & Promo Codes Carousel', desc: 'Live coupons showcase on the home page' },
                  { key: 'showFeaturedHotels', label: 'Featured Hotels & Homestays', desc: 'Database-backed property cards on home page' },
                  { key: 'showCabFleetShowcase', label: 'Commercial Cab Fleet Showcase', desc: 'Live outstation fleet cards on home page' },
                  { key: 'showWhyChooseUs', label: 'Why Choose WanderStay', desc: 'Platform trust & value propositions block' },
                ].map((item) => (
                  <label key={item.key} className="flex items-center justify-between gap-4 p-3 rounded-2xl border border-slate-200 hover:border-[#C25E34] cursor-pointer">
                    <div>
                      <strong className="text-sm text-[#0F172A] block">{item.label}</strong>
                      <span className="text-xs text-slate-500">{item.desc}</span>
                    </div>
                    <AdminSwitch
                      checked={Boolean(siteConfig[item.key])}
                      onChange={(val) => setSiteConfig({ ...siteConfig, [item.key]: val })}
                      label={item.label}
                    />
                  </label>
                ))}
              </div>
            </div>

            {/* Optional / Extra Features & Utilities */}
            <div className="bg-white rounded-3xl border border-[#CBD5E1] p-6 shadow-sm space-y-4">
              <h3 className="text-base font-black text-[#0F172A] border-b border-slate-100 pb-3">
                3. Extra Features &amp; Checkout Add-ons (Disable Any Unnecessary Feature)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {[
                  { key: 'enableCurrencySelector', label: 'Currency Switcher (INR/USD)' },
                  { key: 'enableThemeToggle', label: 'Dark / Light Theme Toggle' },
                  { key: 'enableAirportTransfers', label: 'Airport Pickup & Meet Tab' },
                  { key: 'enableRoundTripBuses', label: 'Round-Trip Bus 10% Savings' },
                  { key: 'enableRouteMaps', label: 'Interactive Route & Hotel Maps' },
                  { key: 'enableZeroCancellation', label: 'Zero-Cancellation Upsell' },
                  { key: 'enableWalletCoins', label: 'Wallet Coins Redemption' },
                  { key: 'enableGstInvoicing', label: 'Corporate GSTIN & Tax Invoices' },
                  { key: 'enableSavedTravelers', label: 'Saved Co-Travelers Autofill' },
                  { key: 'enablePayAtHotel', label: 'Pay at Hotel (₹0 Down)' },
                  { key: 'enableReviews', label: 'Guest Reviews & Ratings' },
                ].map((item) => (
                  <label key={item.key} className="flex items-center justify-between gap-3 p-3 rounded-2xl border border-slate-200 hover:border-[#C25E34] cursor-pointer text-xs">
                    <span className="font-bold text-[#0F172A]">{item.label}</span>
                    <AdminSwitch
                      checked={Boolean(siteConfig[item.key])}
                      onChange={(val) => setSiteConfig({ ...siteConfig, [item.key]: val })}
                      label={item.label}
                    />
                  </label>
                ))}
              </div>
            </div>

            {/* Brand Identity, Hero Copy, Support Contact & Maintenance Mode */}
            <div className="bg-white rounded-3xl border border-[#CBD5E1] p-6 shadow-sm space-y-4">
              <h3 className="text-base font-black text-[#0F172A] border-b border-slate-100 pb-3">
                4. Brand Identity, Support Contact, Hero Messaging &amp; Maintenance
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Website Brand Name</label>
                  <input
                    type="text"
                    value={siteConfig.brandName || ''}
                    onChange={(e) => setSiteConfig({ ...siteConfig, brandName: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 font-semibold focus:border-[#C25E34] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Support Email</label>
                  <input
                    type="email"
                    value={siteConfig.supportEmail || ''}
                    onChange={(e) => setSiteConfig({ ...siteConfig, supportEmail: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 font-semibold focus:border-[#C25E34] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Support Helpline Phone</label>
                  <input
                    type="text"
                    value={siteConfig.supportPhone || ''}
                    onChange={(e) => setSiteConfig({ ...siteConfig, supportPhone: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 font-semibold focus:border-[#C25E34] focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Hero Tagline Pill</label>
                  <input
                    type="text"
                    value={siteConfig.heroTagline || ''}
                    onChange={(e) => setSiteConfig({ ...siteConfig, heroTagline: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 font-semibold focus:border-[#C25E34] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Top Announcement Banner (leave blank to hide)</label>
                  <input
                    type="text"
                    placeholder="e.g. Festive Sale: Flat ₹2,000 OFF on resorts with code MMTWELCOME"
                    value={siteConfig.announcementText || ''}
                    onChange={(e) => setSiteConfig({ ...siteConfig, announcementText: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 font-semibold focus:border-[#C25E34] focus:outline-none"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block font-bold text-slate-600 mb-1">Hero Main Headline</label>
                  <input
                    type="text"
                    value={siteConfig.heroTitle || ''}
                    onChange={(e) => setSiteConfig({ ...siteConfig, heroTitle: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 font-semibold focus:border-[#C25E34] focus:outline-none"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block font-bold text-slate-600 mb-1">Hero Subtitle</label>
                  <textarea
                    rows={2}
                    value={siteConfig.heroSubtitle || ''}
                    onChange={(e) => setSiteConfig({ ...siteConfig, heroSubtitle: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 font-semibold focus:border-[#C25E34] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Zero-Cancellation Fee (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={siteConfig.zeroCancelFee ?? 299}
                    onChange={(e) => setSiteConfig({ ...siteConfig, zeroCancelFee: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 font-semibold focus:border-[#C25E34] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Wallet Coins Discount (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={siteConfig.walletCoinsDiscount ?? 500}
                    onChange={(e) => setSiteConfig({ ...siteConfig, walletCoinsDiscount: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 font-semibold focus:border-[#C25E34] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Support Hours Label</label>
                  <input
                    type="text"
                    value={siteConfig.supportHours || ''}
                    onChange={(e) => setSiteConfig({ ...siteConfig, supportHours: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 font-semibold focus:border-[#C25E34] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Footer Legal Entity Name</label>
                  <input
                    type="text"
                    value={siteConfig.legalEntityName || ''}
                    onChange={(e) => setSiteConfig({ ...siteConfig, legalEntityName: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 font-semibold focus:border-[#C25E34] focus:outline-none"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block font-bold text-slate-600 mb-1">Footer Tagline Description</label>
                  <textarea
                    rows={2}
                    value={siteConfig.footerTagline || ''}
                    onChange={(e) => setSiteConfig({ ...siteConfig, footerTagline: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 font-semibold focus:border-[#C25E34] focus:outline-none"
                  />
                </div>
              </div>

              <label className="flex items-center justify-between gap-4 p-4 rounded-2xl border border-rose-200 bg-rose-50/50 cursor-pointer">
                <div>
                  <strong className="text-sm text-rose-900 block">Maintenance Mode</strong>
                  <span className="text-xs text-rose-700">Temporarily show a scheduled maintenance screen on the public home page</span>
                </div>
                <AdminSwitch
                  checked={Boolean(siteConfig.maintenanceMode)}
                  onChange={(val) => setSiteConfig({ ...siteConfig, maintenanceMode: val })}
                  label="Maintenance Mode"
                />
              </label>
            </div>

            {/* 5. Dynamic Images, Hero Backdrops & City Thumbnails */}
            <div className="bg-white rounded-3xl border border-[#CBD5E1] p-6 shadow-sm space-y-4">
              <h3 className="text-base font-black text-[#0F172A] border-b border-slate-100 pb-3">
                5. Storefront Images, Hero Backdrops &amp; Destination Photos
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                {[
                  { key: 'heroImageUrl', label: 'Home Hero Backdrop Image URL' },
                  { key: 'busesHeroImageUrl', label: 'Buses Hero Backdrop Image URL' },
                  { key: 'defaultHotelImageUrl', label: 'Default Hotel Fallback Thumbnail URL' },
                  { key: 'defaultCabImageUrl', label: 'Default Cab Fallback Thumbnail URL' },
                  { key: 'defaultBusImageUrl', label: 'Default Bus Fallback Thumbnail URL' },
                ].map((imgField) => (
                  <div key={imgField.key} className="flex items-center gap-3 p-3 rounded-2xl border border-slate-200 bg-slate-50/50">
                    <img
                      src={siteConfig[imgField.key] || '/images/hero-mountains.jpg'}
                      alt={imgField.label}
                      className="h-14 w-20 rounded-xl object-cover shrink-0 border border-slate-200 bg-white"
                    />
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label className="block font-bold text-slate-600">{imgField.label}</label>
                        <label className="text-[10px] font-bold text-[#C25E34] hover:underline cursor-pointer shrink-0">
                          Upload File
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) =>
                              handleImageFileSelect(e.target.files?.[0], (url) =>
                                setSiteConfig({ ...siteConfig, [imgField.key]: url })
                              )
                            }
                          />
                        </label>
                      </div>
                      <input
                        type="text"
                        value={siteConfig[imgField.key] || ''}
                        onChange={(e) => setSiteConfig({ ...siteConfig, [imgField.key]: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 bg-white p-2 text-xs font-mono focus:border-[#C25E34] focus:outline-none"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-2 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                    Popular Destination Card Images (Any City)
                  </h4>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <input
                      type="text"
                      placeholder="City (e.g. kerala)"
                      value={newCityName}
                      onChange={(e) => setNewCityName(e.target.value)}
                      className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold w-32 focus:border-[#C25E34] focus:outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Image URL (https://...)"
                      value={newCityUrl}
                      onChange={(e) => setNewCityUrl(e.target.value)}
                      className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono w-48 focus:border-[#C25E34] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const key = newCityName.trim().toLowerCase();
                        if (!key || !newCityUrl.trim()) return;
                        setSiteConfig({
                          ...siteConfig,
                          destinationImages: {
                            ...(siteConfig.destinationImages || {}),
                            [key]: newCityUrl.trim(),
                          },
                        });
                        setNewCityName('');
                        setNewCityUrl('');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#C25E34] text-white font-bold hover:bg-[#A84A24] cursor-pointer"
                    >
                      + Add City
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  {Object.keys(siteConfig.destinationImages || { goa: '', manali: '', jaipur: '', udaipur: '' }).map((cityKey) => {
                    const destMap = siteConfig.destinationImages || {};
                    return (
                      <div key={cityKey} className="flex items-center gap-3 p-3 rounded-2xl border border-slate-200 bg-slate-50/50">
                        <img
                          src={destMap[cityKey] || siteConfig.defaultHotelImageUrl || '/images/hero-mountains.jpg'}
                          alt={cityKey}
                          className="h-14 w-20 rounded-xl object-cover shrink-0 border border-slate-200 bg-white"
                        />
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <label className="block font-bold text-slate-700 capitalize">{cityKey} Photo URL</label>
                            <div className="flex items-center gap-2 shrink-0">
                              <label className="text-[10px] font-bold text-[#C25E34] hover:underline cursor-pointer">
                                Upload
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) =>
                                    handleImageFileSelect(e.target.files?.[0], (url) =>
                                      setSiteConfig({
                                        ...siteConfig,
                                        destinationImages: {
                                          ...(siteConfig.destinationImages || {}),
                                          [cityKey]: url,
                                        },
                                      })
                                    )
                                  }
                                />
                              </label>
                              <button
                                type="button"
                                onClick={() => {
                                  const next = { ...(siteConfig.destinationImages || {}) };
                                  delete next[cityKey];
                                  setSiteConfig({ ...siteConfig, destinationImages: next });
                                }}
                                className="text-[10px] font-bold text-rose-600 hover:underline cursor-pointer"
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                          <input
                            type="text"
                            value={destMap[cityKey] || ''}
                            onChange={(e) =>
                              setSiteConfig({
                                ...siteConfig,
                                destinationImages: {
                                  ...(siteConfig.destinationImages || {}),
                                  [cityKey]: e.target.value,
                                },
                              })
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white p-2 text-xs font-mono focus:border-[#C25E34] focus:outline-none"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 9: SUPPORT TICKETS */}
        {activeTab === 'TICKETS' && (
          <div className="rounded-2xl bg-white border border-slate-200/90 overflow-hidden shadow-2xs">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-base font-extrabold text-[#0F172A]">Customer Support Tickets</h2>
                <p className="text-xs text-slate-500">All tickets submitted via the traveler Help Center</p>
              </div>
              <span className="text-xs font-bold text-[#C25E34]">{supportTickets.length} Total Tickets</span>
            </div>

            {supportTickets.length === 0 ? (
              <div className="p-12 text-center text-xs text-slate-500">
                No support tickets have been submitted yet.
              </div>
            ) : (
              <div className="overflow-x-auto text-xs">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 text-slate-600 uppercase tracking-wider text-[10px] border-b border-slate-200">
                    <tr>
                      <th className="p-3.5">Ticket #</th>
                      <th className="p-3.5">Subject &amp; Message</th>
                      <th className="p-3.5">Booking Ref</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {supportTickets.map((t) => (
                      <tr key={t.id} className="hover:bg-slate-50/70">
                        <td className="p-3.5 font-mono font-bold text-[#0F172A]">{t.ticketNumber}</td>
                        <td className="p-3.5 max-w-md">
                          <strong className="block text-[#0F172A]">{t.subject}</strong>
                          <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">{t.message}</p>
                        </td>
                        <td className="p-3.5 font-mono text-slate-600">{t.bookingReference || '—'}</td>
                        <td className="p-3.5">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                            t.status === 'RESOLVED'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}>
                            {t.status}
                          </span>
                        </td>
                        <td className="p-3.5 text-right">
                          {t.status !== 'RESOLVED' && (
                            <button
                              type="button"
                              onClick={async () => {
                                await apiClient.updateAdminTicketStatus(t.id, 'RESOLVED');
                                setSupportTickets((prev) =>
                                  prev.map((item) => (item.id === t.id ? { ...item, status: 'RESOLVED' } : item))
                                );
                              }}
                              className="px-3 py-1 rounded-lg bg-[#C25E34] text-white text-[11px] font-bold hover:bg-[#A84A24] cursor-pointer"
                            >
                              Mark Resolved
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
        </main>
      </div>
    </div>
  );
}
