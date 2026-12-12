const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://travel-booking-platform-z99z.onrender.com/api/v1';

function getStoredToken(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function getAuthHeaders(tokenKey: 'wanderstay_customer_token' | 'wanderstay_partner_token' | 'wanderstay_admin_token', extraJson = true): Record<string, string> {
  const headers: Record<string, string> = {};
  if (extraJson) headers['Content-Type'] = 'application/json';
  const token = getStoredToken(tokenKey);
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

export interface DestinationResponse {
  id: string;
  name: string;
  state: string;
  type: string;
  hotelCount: number;
}

export interface CabQuoteResponse {
  tripType: string;
  from: string;
  to: string;
  departureDate: string;
  pickupTime: string;
  estimatedDistanceKm: number;
  durationMinutes: number;
  options: {
    id: string;
    category: string;
    name: string;
    modelExamples: string;
    seatCapacity: number;
    luggageCapacity: number;
    ac: boolean;
    imageUrl: string;
    baseFarePerKm: number;
    extraKmRate: number;
    driverAllowance: number;
    totalEstimatedFare: number;
    freeCancellationHours: number;
  }[];
}

export const apiClient = {
  // --- CUSTOMER AUTH, CO-TRAVELERS & SUPPORT ---
  async sendOtp(emailOrPhone: string) {
    const payload = emailOrPhone.includes('@')
      ? { email: emailOrPhone }
      : { phone: emailOrPhone };
    const res = await fetch(`${API_BASE_URL}/auth/send-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to send verification OTP');
    }
    return await res.json();
  },

  async verifyOtp(payload: { email?: string; phone?: string; otp: string; name?: string }) {
    const res = await fetch(`${API_BASE_URL}/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'OTP verification failed');
    }
    return await res.json();
  },

  async getSavedTravelers() {
    const token = getStoredToken('wanderstay_customer_token');
    if (!token) return [];
    try {
      const res = await fetch(`${API_BASE_URL}/auth/travelers`, {
        headers: getAuthHeaders('wanderstay_customer_token', false),
      });
      if (!res.ok) return [];
      return await res.json();
    } catch {
      return [];
    }
  },

  async saveTraveler(payload: any) {
    const token = getStoredToken('wanderstay_customer_token');
    if (!token) return null;
    const res = await fetch(`${API_BASE_URL}/auth/travelers`, {
      method: 'POST',
      headers: getAuthHeaders('wanderstay_customer_token'),
      body: JSON.stringify(payload),
    });
    if (!res.ok) return null;
    return await res.json();
  },

  async deleteTraveler(id: string) {
    const token = getStoredToken('wanderstay_customer_token');
    if (!token) return;
    await fetch(`${API_BASE_URL}/auth/travelers/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getAuthHeaders('wanderstay_customer_token', false),
    });
  },

  async createSupportTicket(payload: { subject: string; bookingReference?: string; message: string; email?: string }) {
    const res = await fetch(`${API_BASE_URL}/auth/support/tickets`, {
      method: 'POST',
      headers: getAuthHeaders('wanderstay_customer_token'),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to submit support ticket');
    }
    return await res.json();
  },

  // --- HOTELS DISCOVERY ---
  async getDestinations(query = ''): Promise<DestinationResponse[]> {
    try {
      const res = await fetch(`${API_BASE_URL}/hotels/destinations?query=${encodeURIComponent(query)}`);
      if (!res.ok) throw new Error('Failed to fetch destinations');
      return await res.json();
    } catch {
      return [];
    }
  },

  async searchHotels(payload: {
    destination: string;
    checkInDate: string;
    checkOutDate: string;
    rooms?: number;
    adults?: number;
    starRatings?: number[];
    maxPrice?: number;
  }) {
    try {
      const res = await fetch(`${API_BASE_URL}/hotels/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Failed to search hotels');
      return await res.json();
    } catch {
      return null;
    }
  },

  async getHotelDetails(id: string, checkIn?: string, checkOut?: string) {
    try {
      const qs = new URLSearchParams();
      if (checkIn) qs.set('checkIn', checkIn);
      if (checkOut) qs.set('checkOut', checkOut);
      const query = qs.toString() ? `?${qs.toString()}` : '';
      const res = await fetch(`${API_BASE_URL}/hotels/${encodeURIComponent(id)}${query}`);
      if (!res.ok) throw new Error('Failed to fetch hotel details');
      return await res.json();
    } catch {
      return null;
    }
  },

  async getHotelInventory(hotelId: string, from?: string, to?: string) {
    try {
      const qs = new URLSearchParams();
      if (from) qs.set('from', from);
      if (to) qs.set('to', to);
      const query = qs.toString() ? `?${qs.toString()}` : '';
      const res = await fetch(`${API_BASE_URL}/hotels/${encodeURIComponent(hotelId)}/inventory${query}`);
      if (!res.ok) throw new Error('Failed to fetch hotel inventory');
      return await res.json();
    } catch {
      return null;
    }
  },

  async updateHotelInventory(
    hotelId: string,
    payload: {
      updates?: Array<{
        roomTypeId: string;
        date: string;
        availableRooms?: number;
        priceOverride?: number | null;
      }>;
      icalImportUrl?: string;
      channelWebhookUrl?: string;
      channelApiKey?: string;
    },
  ) {
    const res = await fetch(`${API_BASE_URL}/hotels/${encodeURIComponent(hotelId)}/inventory`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message || 'Failed to update inventory');
    }
    return await res.json();
  },

  async syncHotelIcal(hotelId: string, icalImportUrl?: string) {
    const res = await fetch(`${API_BASE_URL}/hotels/${encodeURIComponent(hotelId)}/ical/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ icalImportUrl }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message || 'Failed to sync iCal feed');
    }
    return await res.json();
  },

  getHotelIcalExportUrl(hotelId: string) {
    return `${API_BASE_URL}/hotels/${encodeURIComponent(hotelId)}/ical.ics`;
  },

  async getHotelRooms(id: string) {
    try {
      const res = await fetch(`${API_BASE_URL}/hotels/${encodeURIComponent(id)}/rooms`);
      if (!res.ok) throw new Error('Failed to fetch hotel rooms');
      return await res.json();
    } catch {
      return null;
    }
  },

  // --- BOOKINGS & PAYMENTS ---
  async initiateCabBooking(payload: {
    cabVehicleId?: string;
    cabCategoryId: string;
    tripType: string;
    sourceCity: string;
    destinationCity?: string;
    pickupDate: string;
    pickupTime: string;
    passengerName: string;
    passengerPhone: string;
    passengerEmail: string;
    pickupAddress: string;
    dropAddress?: string;
    baseFare: number;
    tollTaxes: number;
    couponCode?: string;
  }) {
    const res = await fetch(`${API_BASE_URL}/bookings/cabs/initiate`, {
      method: 'POST',
      headers: getAuthHeaders('wanderstay_customer_token'),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to initiate cab booking');
    }
    return await res.json();
  },

  async listBookings() {
    const token = getStoredToken('wanderstay_customer_token');
    if (!token) return [];
    const res = await fetch(`${API_BASE_URL}/bookings`, {
      headers: getAuthHeaders('wanderstay_customer_token', false),
    });
    if (!res.ok) {
      if (res.status === 401) return [];
      throw new Error('Failed to list bookings');
    }
    return await res.json();
  },

  async getBookingByReference(reference: string) {
    const res = await fetch(`${API_BASE_URL}/bookings/${encodeURIComponent(reference)}`, {
      headers: getAuthHeaders('wanderstay_customer_token', false),
    });
    if (!res.ok) throw new Error('Booking not found');
    return await res.json();
  },

  async getCabQuote(payload: {
    tripType: string;
    pickupLocation: string;
    dropLocation: string;
    departureDate: string;
    pickupTime?: string;
  }): Promise<CabQuoteResponse | null> {
    try {
      const res = await fetch(`${API_BASE_URL}/cabs/quote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Failed to fetch cab quote');
      return await res.json();
    } catch {
      return null;
    }
  },

  async initiateBooking(payload: {
    hotelId: string;
    roomTypeId: string;
    checkInDate: string;
    checkOutDate: string;
    baseAmount: number;
    guestName: string;
    guestEmail: string;
    guestPhone: string;
    couponCode?: string;
    zeroCancellationInsurance?: boolean;
    specialRequests?: string[];
    gstinDetails?: {
      companyName: string;
      gstin: string;
      companyAddress?: string;
    };
    walletCoinsRedeemed?: number;
    paymentMode?: string;
    mealPlan?: string;
    numberOfRooms?: number;
  }) {
    const res = await fetch(`${API_BASE_URL}/bookings/hotels/initiate`, {
      method: 'POST',
      headers: getAuthHeaders('wanderstay_customer_token'),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to initiate booking');
    }
    return await res.json();
  },

  async verifyPayment(payload: {
    bookingReference: string;
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
  }) {
    const res = await fetch(`${API_BASE_URL}/payments/verify`, {
      method: 'POST',
      headers: getAuthHeaders('wanderstay_customer_token'),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Payment verification failed');
    }
    return await res.json();
  },

  async cancelBooking(reference: string, reason?: string) {
    const res = await fetch(`${API_BASE_URL}/bookings/${encodeURIComponent(reference)}/cancel`, {
      method: 'POST',
      headers: getAuthHeaders('wanderstay_customer_token'),
      body: JSON.stringify({ reason }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to cancel booking');
    }
    return await res.json();
  },

  async verifyCoupon(payload: { code: string; orderAmount: number; category: string }) {
    try {
      const res = await fetch(`${API_BASE_URL}/coupons/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Invalid coupon');
      }
      return await res.json();
    } catch (e: any) {
      return { valid: false, message: e.message || 'Coupon could not be applied' };
    }
  },

  async getActiveCoupons(category?: string) {
    try {
      const url = category
        ? `${API_BASE_URL}/coupons/active?category=${encodeURIComponent(category)}`
        : `${API_BASE_URL}/coupons/active`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch coupons');
      return await res.json();
    } catch {
      return [];
    }
  },

  async submitReview(payload: any) {
    const res = await fetch(`${API_BASE_URL}/reviews/submit`, {
      method: 'POST',
      headers: getAuthHeaders('wanderstay_customer_token'),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to submit review');
    }
    return await res.json();
  },

  async getHotelReviews(hotelId: string) {
    try {
      const res = await fetch(`${API_BASE_URL}/reviews/hotel/${encodeURIComponent(hotelId)}`);
      if (!res.ok) throw new Error('Failed to fetch reviews');
      return await res.json();
    } catch {
      return { totalReviews: 0, averageRating: 0, reviews: [] };
    }
  },

  // --- UNIFIED TRAVEL PARTNER PORTAL ---
  async partnerRegister(payload: {
    businessName: string;
    contactName: string;
    email: string;
    phone: string;
    password: string;
    services: ('HOTELS' | 'CABS' | 'BUSES')[];
  }) {
    const res = await fetch(`${API_BASE_URL}/partner/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Partner registration failed');
    }
    return await res.json();
  },

  async partnerLogin(payload: { email: string; password: string }) {
    const res = await fetch(`${API_BASE_URL}/partner/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Invalid partner email or password');
    }
    return await res.json();
  },

  async getPartnerProfile(partnerId: string) {
    try {
      const res = await fetch(`${API_BASE_URL}/partner/profile?partnerId=${encodeURIComponent(partnerId)}`, {
        headers: getAuthHeaders('wanderstay_partner_token', false),
      });
      if (!res.ok) throw new Error('Failed to load profile');
      const data = await res.json();
      return data.partner;
    } catch {
      return null;
    }
  },

  async updatePartnerServices(partnerId: string, services: ('HOTELS' | 'CABS' | 'BUSES')[]) {
    const res = await fetch(`${API_BASE_URL}/partner/services?partnerId=${encodeURIComponent(partnerId)}`, {
      method: 'PATCH',
      headers: getAuthHeaders('wanderstay_partner_token'),
      body: JSON.stringify({ services }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to update partner services');
    }
    return await res.json();
  },

  async getPartnerOverview(partnerId?: string) {
    try {
      const url = partnerId
        ? `${API_BASE_URL}/partner/overview?partnerId=${encodeURIComponent(partnerId)}`
        : `${API_BASE_URL}/partner/overview`;
      const res = await fetch(url, {
        headers: getAuthHeaders('wanderstay_partner_token', false),
      });
      if (!res.ok) throw new Error('Failed to load partner overview');
      const data = await res.json();
      return data.data;
    } catch {
      return null;
    }
  },

  async createPartnerProperty(payload: any, partnerId?: string) {
    const url = partnerId
      ? `${API_BASE_URL}/partner/properties?partnerId=${encodeURIComponent(partnerId)}`
      : `${API_BASE_URL}/partner/properties`;
    const res = await fetch(url, {
      method: 'POST',
      headers: getAuthHeaders('wanderstay_partner_token'),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to list property');
    }
    return await res.json();
  },

  async getPartnerProperties(partnerId?: string) {
    try {
      const url = partnerId
        ? `${API_BASE_URL}/partner/properties?partnerId=${encodeURIComponent(partnerId)}`
        : `${API_BASE_URL}/partner/properties`;
      const res = await fetch(url, {
        headers: getAuthHeaders('wanderstay_partner_token', false),
      });
      if (!res.ok) throw new Error('Failed to fetch partner properties');
      const data = await res.json();
      return data.data || [];
    } catch {
      return [];
    }
  },

  async updatePartnerRates(propertyId: string, payload: any) {
    const res = await fetch(`${API_BASE_URL}/partner/properties/${encodeURIComponent(propertyId)}/rates`, {
      method: 'PUT',
      headers: getAuthHeaders('wanderstay_partner_token'),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to update rates');
    return await res.json();
  },

  async getPartnerBookings(partnerId?: string) {
    try {
      const url = partnerId
        ? `${API_BASE_URL}/partner/bookings?partnerId=${encodeURIComponent(partnerId)}`
        : `${API_BASE_URL}/partner/bookings`;
      const res = await fetch(url, {
        headers: getAuthHeaders('wanderstay_partner_token', false),
      });
      if (!res.ok) throw new Error('Failed to fetch partner bookings');
      const data = await res.json();
      return data.data || [];
    } catch {
      return [];
    }
  },

  // --- CAB OPERATOR FLEET ---
  async createOperatorVehicle(payload: any) {
    const res = await fetch(`${API_BASE_URL}/operator/vehicles`, {
      method: 'POST',
      headers: getAuthHeaders('wanderstay_partner_token'),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to register vehicle');
    }
    return await res.json();
  },

  async getOperatorVehicles(operatorId?: string) {
    try {
      const url = operatorId
        ? `${API_BASE_URL}/operator/vehicles?operatorId=${encodeURIComponent(operatorId)}`
        : `${API_BASE_URL}/operator/vehicles`;
      const res = await fetch(url, {
        headers: getAuthHeaders('wanderstay_partner_token', false),
      });
      if (!res.ok) throw new Error('Failed to fetch operator vehicles');
      const data = await res.json();
      return data.data || [];
    } catch {
      return [];
    }
  },

  async getPartnerVehicles(partnerId?: string) {
    return this.getOperatorVehicles(partnerId);
  },

  async createPartnerBus(payload: any, partnerId?: string) {
    const url = partnerId
      ? `${API_BASE_URL}/partner/buses?partnerId=${encodeURIComponent(partnerId)}`
      : `${API_BASE_URL}/partner/buses`;
    const res = await fetch(url, {
      method: 'POST',
      headers: getAuthHeaders('wanderstay_partner_token'),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to list bus route');
    }
    return await res.json();
  },

  async getPartnerBuses(partnerId?: string) {
    try {
      const url = partnerId
        ? `${API_BASE_URL}/partner/buses?partnerId=${encodeURIComponent(partnerId)}`
        : `${API_BASE_URL}/partner/buses`;
      const res = await fetch(url, {
        headers: getAuthHeaders('wanderstay_partner_token', false),
      });
      if (!res.ok) throw new Error('Failed to fetch partner buses');
      const data = await res.json();
      return data.data || [];
    } catch {
      return [];
    }
  },

  async getOperatorTrips(operatorId?: string) {
    try {
      const url = operatorId
        ? `${API_BASE_URL}/operator/trips?operatorId=${encodeURIComponent(operatorId)}`
        : `${API_BASE_URL}/operator/trips`;
      const res = await fetch(url, {
        headers: getAuthHeaders('wanderstay_partner_token', false),
      });
      if (!res.ok) throw new Error('Failed to fetch operator trips');
      const data = await res.json();
      return data.data || [];
    } catch {
      return [];
    }
  },

  // --- SUPER ADMIN PORTAL ---
  async adminLogin(payload: { email: string; password: string }) {
    const res = await fetch(`${API_BASE_URL}/admin/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Invalid Super Admin credentials');
    }
    return await res.json();
  },

  async getAdminOverview() {
    try {
      const res = await fetch(`${API_BASE_URL}/admin/overview`, {
        headers: getAuthHeaders('wanderstay_admin_token', false),
      });
      if (!res.ok) throw new Error('Failed to load admin overview');
      const data = await res.json();
      return data.data;
    } catch {
      return null;
    }
  },

  async getAdminPendingApprovals() {
    try {
      const res = await fetch(`${API_BASE_URL}/admin/approvals/pending`, {
        headers: getAuthHeaders('wanderstay_admin_token', false),
      });
      if (!res.ok) throw new Error('Failed to load pending approvals');
      const data = await res.json();
      return data.data;
    } catch {
      return { properties: [], vehicles: [], totalPending: 0 };
    }
  },

  async submitApprovalDecision(payload: {
    type: 'PROPERTY' | 'VEHICLE';
    id: string;
    decision: 'APPROVE' | 'REJECT';
    notes?: string;
  }) {
    const res = await fetch(`${API_BASE_URL}/admin/approvals/decision`, {
      method: 'POST',
      headers: getAuthHeaders('wanderstay_admin_token'),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to submit approval decision');
    return await res.json();
  },

  async getAdminProperties() {
    try {
      const res = await fetch(`${API_BASE_URL}/admin/properties`, {
        headers: getAuthHeaders('wanderstay_admin_token', false),
      });
      if (!res.ok) throw new Error('Failed to load properties');
      const data = await res.json();
      return data.data || [];
    } catch {
      return [];
    }
  },

  async toggleAdminProperty(id: string) {
    const res = await fetch(`${API_BASE_URL}/admin/properties/${encodeURIComponent(id)}/toggle`, {
      method: 'POST',
      headers: getAuthHeaders('wanderstay_admin_token', false),
    });
    if (!res.ok) throw new Error('Failed to toggle property status');
    return await res.json();
  },

  async getAdminVehicles() {
    try {
      const res = await fetch(`${API_BASE_URL}/admin/vehicles`, {
        headers: getAuthHeaders('wanderstay_admin_token', false),
      });
      if (!res.ok) throw new Error('Failed to load vehicles');
      const data = await res.json();
      return data.data || [];
    } catch {
      return [];
    }
  },

  async toggleAdminVehicle(id: string) {
    const res = await fetch(`${API_BASE_URL}/admin/vehicles/${encodeURIComponent(id)}/toggle`, {
      method: 'POST',
      headers: getAuthHeaders('wanderstay_admin_token', false),
    });
    if (!res.ok) throw new Error('Failed to toggle vehicle status');
    return await res.json();
  },

  async getAdminBookings() {
    try {
      const res = await fetch(`${API_BASE_URL}/admin/bookings`, {
        headers: getAuthHeaders('wanderstay_admin_token', false),
      });
      if (!res.ok) throw new Error('Failed to load bookings');
      const data = await res.json();
      return data.data || [];
    } catch {
      return [];
    }
  },

  async getBookingInvoice(reference: string) {
    const res = await fetch(`${API_BASE_URL}/bookings/${encodeURIComponent(reference)}/invoice`, {
      headers: getAuthHeaders('wanderstay_customer_token', false),
    });
    if (!res.ok) throw new Error('Failed to fetch invoice');
    return await res.json();
  },

  async getAdminCoupons() {
    try {
      const res = await fetch(`${API_BASE_URL}/admin/coupons`, {
        headers: getAuthHeaders('wanderstay_admin_token', false),
      });
      if (!res.ok) throw new Error('Failed to fetch admin coupons');
      const data = await res.json();
      return data.data || [];
    } catch {
      return [];
    }
  },

  async createAdminCoupon(payload: any) {
    const res = await fetch(`${API_BASE_URL}/admin/coupons`, {
      method: 'POST',
      headers: getAuthHeaders('wanderstay_admin_token'),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to create coupon');
    return await res.json();
  },

  // --- BUS BOOKINGS ---
  async searchBuses(payload: {
    fromCity?: string;
    toCity?: string;
    travelDate?: string;
    busType?: string;
    maxFare?: number;
  }) {
    try {
      const res = await fetch(`${API_BASE_URL}/buses/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Failed to search buses');
      return await res.json();
    } catch {
      return { total: 0, buses: [] };
    }
  },

  async getPopularBusRoutes() {
    try {
      const res = await fetch(`${API_BASE_URL}/buses/routes/popular`);
      if (!res.ok) throw new Error('Failed to fetch popular bus routes');
      return await res.json();
    } catch {
      return [];
    }
  },

  async getBusById(id: string, travelDate?: string) {
    const url = travelDate
      ? `${API_BASE_URL}/buses/${encodeURIComponent(id)}?travelDate=${encodeURIComponent(travelDate)}`
      : `${API_BASE_URL}/buses/${encodeURIComponent(id)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to load bus details');
    return await res.json();
  },

  async initiateBusBooking(payload: any) {
    const res = await fetch(`${API_BASE_URL}/bookings/buses/initiate`, {
      method: 'POST',
      headers: getAuthHeaders('wanderstay_customer_token'),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to reserve bus seats');
    }
    return await res.json();
  },

  async getAdminBuses() {
    try {
      const res = await fetch(`${API_BASE_URL}/admin/buses`, {
        headers: getAuthHeaders('wanderstay_admin_token', false),
      });
      if (!res.ok) throw new Error('Failed to load admin buses');
      const data = await res.json();
      return data.data || [];
    } catch {
      return [];
    }
  },

  async createAdminBus(payload: any) {
    const res = await fetch(`${API_BASE_URL}/admin/buses`, {
      method: 'POST',
      headers: getAuthHeaders('wanderstay_admin_token'),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to create bus route');
    return await res.json();
  },

  async toggleAdminBus(id: string) {
    const res = await fetch(`${API_BASE_URL}/admin/buses/${encodeURIComponent(id)}/toggle`, {
      method: 'POST',
      headers: getAuthHeaders('wanderstay_admin_token', false),
    });
    if (!res.ok) throw new Error('Failed to toggle bus status');
    return await res.json();
  },

  async deleteAdminBus(id: string) {
    const res = await fetch(`${API_BASE_URL}/admin/buses/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getAuthHeaders('wanderstay_admin_token', false),
    });
    if (!res.ok) throw new Error('Failed to delete bus');
    return await res.json();
  },

  // --- PLATFORM SITE CONTROLS (SUPER ADMIN CMS & FEATURE FLAGS) ---
  async getPublicSiteConfig() {
    const fallback = {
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
    };
    try {
      const res = await fetch(`${API_BASE_URL}/admin/site-config/public`);
      if (!res.ok) return fallback;
      const json = await res.json();
      return json.data || fallback;
    } catch {
      return fallback;
    }
  },

  async getAdminSiteConfig() {
    const res = await fetch(`${API_BASE_URL}/admin/site-config`, {
      headers: getAuthHeaders('wanderstay_admin_token', false),
    });
    if (!res.ok) throw new Error('Failed to load site controls');
    const json = await res.json();
    return json.data;
  },

  async updateAdminSiteConfig(payload: any) {
    const res = await fetch(`${API_BASE_URL}/admin/site-config`, {
      method: 'PATCH',
      headers: getAuthHeaders('wanderstay_admin_token'),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to save site controls');
    }
    return await res.json();
  },

  async getAdminTickets() {
    try {
      const res = await fetch(`${API_BASE_URL}/admin/tickets`, {
        headers: getAuthHeaders('wanderstay_admin_token', false),
      });
      if (!res.ok) return [];
      const json = await res.json();
      return json.data || [];
    } catch {
      return [];
    }
  },

  async updateAdminTicketStatus(id: string, status: string) {
    const res = await fetch(`${API_BASE_URL}/admin/tickets/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: getAuthHeaders('wanderstay_admin_token'),
      body: JSON.stringify({ status }),
    });
    if (!res.ok) throw new Error('Failed to update ticket status');
    return await res.json();
  },

  async updateAdminPropertyImage(id: string, imageUrl: string) {
    const res = await fetch(`${API_BASE_URL}/admin/properties/${encodeURIComponent(id)}/image`, {
      method: 'PATCH',
      headers: getAuthHeaders('wanderstay_admin_token'),
      body: JSON.stringify({ imageUrl }),
    });
    if (!res.ok) throw new Error('Failed to update property image');
    return await res.json();
  },

  async updateAdminVehicleImage(id: string, imageUrl: string) {
    const res = await fetch(`${API_BASE_URL}/admin/vehicles/${encodeURIComponent(id)}/image`, {
      method: 'PATCH',
      headers: getAuthHeaders('wanderstay_admin_token'),
      body: JSON.stringify({ imageUrl }),
    });
    if (!res.ok) throw new Error('Failed to update vehicle image');
    return await res.json();
  },
};
