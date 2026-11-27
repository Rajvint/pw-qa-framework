import { expect, test } from '../../../fixtures/restful-booker';
import { BookingSchema, CreatedBookingSchema } from '../../../api/restful-booker/schemas';
import { buildBooking } from '../../../test-data/bookings';
import { expectJson } from '../../../utils/api';
import { regression, roleTag, smoke } from '../../../utils/tags';

test.describe('Booking lifecycle', { tag: [roleTag('admin')] }, () => {
  test(
    'create returns the booking with a new id',
    { tag: [smoke, regression] },
    async ({ api, bookings }) => {
      const payload = buildBooking();

      const response = await api.create(payload);
      await bookings.track(response);

      const created = await expectJson(response, 200, CreatedBookingSchema);

      expect(created.booking).toEqual(payload);
    },
  );

  test(
    'read returns exactly what was stored',
    { tag: [smoke, regression] },
    async ({ api, booking }) => {
      const fetched = await expectJson(await api.get(booking.bookingid), 200, BookingSchema);

      expect(fetched).toEqual(booking.booking);
    },
  );

  test('booking is findable by name', { tag: [regression] }, async ({ api, booking }) => {
    const { firstname, lastname } = booking.booking;

    const response = await api.list({ firstname, lastname });

    expect(response.status()).toBe(200);
    expect(await response.json()).toContainEqual({ bookingid: booking.bookingid });
  });

  test('PUT replaces the whole booking', { tag: [regression] }, async ({ api, booking }) => {
    const replacement = buildBooking({ firstname: 'Grace', totalprice: 999, depositpaid: false });

    const updated = await expectJson(
      await api.update(booking.bookingid, replacement),
      200,
      BookingSchema,
    );

    expect(updated).toEqual(replacement);
    expect(await expectJson(await api.get(booking.bookingid), 200, BookingSchema)).toEqual(
      replacement,
    );
  });

  test('PATCH changes only the given fields', { tag: [regression] }, async ({ api, booking }) => {
    const patched = await expectJson(
      await api.patch(booking.bookingid, { firstname: 'Patched', totalprice: 1 }),
      200,
      BookingSchema,
    );

    expect(patched).toEqual({ ...booking.booking, firstname: 'Patched', totalprice: 1 });
  });

  test('DELETE removes the booking', { tag: [smoke, regression] }, async ({ api, booking }) => {
    const response = await api.delete(booking.bookingid);

    // Restful-Booker answers 201 Created for a successful delete (documented quirk).
    expect(response.status()).toBe(201);
    expect((await api.get(booking.bookingid)).status()).toBe(404);
  });
});
