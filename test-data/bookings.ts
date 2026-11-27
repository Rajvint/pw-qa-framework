import { randomUUID } from 'node:crypto';
import type { Booking } from '../api/restful-booker/schemas';

const isoDate = (daysFromNow: number): string => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysFromNow);
  return d.toISOString().slice(0, 10);
};

/**
 * Builds a valid booking. Every call gets a unique last name, so tests running in parallel
 * (and other people using the shared public API) can never collide on data.
 */
export function buildBooking(overrides: Partial<Booking> = {}): Booking {
  return {
    firstname: 'QA',
    lastname: `Auto-${randomUUID().slice(0, 8)}`,
    totalprice: 150,
    depositpaid: true,
    bookingdates: { checkin: isoDate(30), checkout: isoDate(33) },
    additionalneeds: 'Breakfast',
    ...overrides,
  };
}
