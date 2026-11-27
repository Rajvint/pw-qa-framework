import { z } from 'zod';

/**
 * Response contracts for Restful-Booker. Types are inferred from the schemas, so the
 * compile-time types and the runtime checks can never drift apart.
 *
 * Objects are not `strict`: an extra field added by the API is not a regression for consumers,
 * while a missing or wrongly-typed field is.
 */
export const BookingDatesSchema = z.object({
  checkin: z.iso.date(),
  checkout: z.iso.date(),
});

export const BookingSchema = z.object({
  firstname: z.string().min(1),
  lastname: z.string().min(1),
  totalprice: z.number().int().nonnegative(),
  depositpaid: z.boolean(),
  bookingdates: BookingDatesSchema,
  additionalneeds: z.string().optional(),
});

export const CreatedBookingSchema = z.object({
  bookingid: z.number().int().positive(),
  booking: BookingSchema,
});

export const AuthTokenSchema = z.object({ token: z.string().min(1) });

export const BookingIdListSchema = z.array(z.object({ bookingid: z.number().int().positive() }));

export type Booking = z.infer<typeof BookingSchema>;
export type CreatedBooking = z.infer<typeof CreatedBookingSchema>;
