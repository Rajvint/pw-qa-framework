import { test as base, type APIResponse } from '@playwright/test';
import { requireEnv } from '../config/env';
import { BookingClient } from '../api/restful-booker/BookingClient';
import {
  CreatedBookingSchema,
  type Booking,
  type CreatedBooking,
} from '../api/restful-booker/schemas';
import { buildBooking } from '../test-data/bookings';
import { expectJson } from '../utils/api';

interface BookingFactory {
  /** Creates a booking via the API and registers it for cleanup. */
  create(overrides?: Partial<Booking>): Promise<CreatedBooking>;
  /**
   * Registers whatever a raw `POST /booking` response created (if anything) for cleanup.
   * Lets a test exercise create directly - even an "invalid" create the API wrongly accepts -
   * without leaking data.
   */
  track(response: APIResponse): Promise<void>;
}

interface Fixtures {
  /** Authenticated client (token fetched per test: the public instance resets its tokens). */
  api: BookingClient;
  /** Unauthenticated client. */
  anonymousApi: BookingClient;
  bookings: BookingFactory;
  /** A fresh booking that exists for the duration of one test. */
  booking: CreatedBooking;
}

export const test = base.extend<Fixtures>({
  anonymousApi: async ({ request }, use) => {
    await use(new BookingClient(request));
  },

  api: async ({ request }, use) => {
    const token = await BookingClient.authenticate(request, {
      username: requireEnv('RESTFUL_BOOKER_USERNAME'),
      password: requireEnv('RESTFUL_BOOKER_PASSWORD'),
    });
    await use(new BookingClient(request, token));
  },

  bookings: async ({ api }, use, testInfo) => {
    const created = new Set<number>();

    await use({
      async create(overrides) {
        const booking = await expectJson(
          await api.create(buildBooking(overrides)),
          200,
          CreatedBookingSchema,
        );
        created.add(booking.bookingid);
        return booking;
      },
      async track(response) {
        if (!response.ok()) return;
        const body = (await response.json()) as { bookingid?: unknown };
        if (typeof body.bookingid === 'number') created.add(body.bookingid);
      },
    });

    // Teardown runs whether the test passed or failed. 201 is this API's "deleted";
    // 404/405 means the test already deleted it (or the nightly reset did) - both fine.
    for (const id of created) {
      const response = await api.delete(id);
      if (![200, 201, 404, 405].includes(response.status())) {
        testInfo.annotations.push({
          type: 'cleanup-warning',
          description: `DELETE booking/${id} returned ${response.status()}`,
        });
      }
    }
  },

  booking: async ({ bookings }, use) => {
    await use(await bookings.create());
  },
});

export { expect } from '@playwright/test';
