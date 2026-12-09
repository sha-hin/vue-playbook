export type BookingStatus = 'confirmed' | 'pending' | 'cancelled';

/** A booking as BookingResource sends it. */
export type Booking = {
    id: number;
    guest: string;
    room: string;
    /** The day the guest arrives, as YYYY-MM-DD. */
    checkIn: string;
    /** The day the guest leaves, as YYYY-MM-DD. */
    checkOut: string;
    /** The price of one night, in cents. */
    nightlyRateCents: number;
    status: BookingStatus;
};
