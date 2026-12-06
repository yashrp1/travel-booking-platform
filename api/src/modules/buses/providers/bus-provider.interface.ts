export interface BusSearchParams {
  from: string;
  to: string;
  travelDate: string;
}

export interface BusTripSummary {
  provider: 'LOCAL' | string;
  tripId: string;
  operatorName: string;
  busType: string;
  departureTime: string;
  arrivalTime: string;
  availableSeats: number;
  baseFare: number;
}

export interface BusSeatLayout {
  tripId: string;
  seats: Array<{
    seatNumber: string;
    deck: 'LOWER' | 'UPPER';
    isAvailable: boolean;
    isLadiesOnly?: boolean;
    fare: number;
  }>;
}

export interface BusBlockRequest {
  tripId: string;
  seatNumbers: string[];
  passengerName: string;
  passengerPhone: string;
  boardingPoint?: string;
  droppingPoint?: string;
}

export interface BusBlockResult {
  blockKey: string;
  expiresAt: string;
  totalFare: number;
}

export interface BusConfirmResult {
  pnr: string;
  ticketNumber: string;
  status: 'CONFIRMED' | 'FAILED';
}

export interface IBusProvider {
  readonly providerName: string;
  searchTrips(params: BusSearchParams): Promise<BusTripSummary[]>;
  getSeatLayout(tripId: string): Promise<BusSeatLayout>;
  blockSeats(request: BusBlockRequest): Promise<BusBlockResult>;
  confirmBooking(blockKey: string, paymentReference: string): Promise<BusConfirmResult>;
  cancelBooking(pnr: string): Promise<{ cancelled: boolean; refundAmount?: number }>;
}

