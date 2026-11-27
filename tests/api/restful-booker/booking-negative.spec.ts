import { expect, test } from '../../../fixtures/restful-booker';
import { BookingSchema } from '../../../api/restful-booker/schemas';
import { buildBooking } from '../../../test-data/bookings';
import { expectJson } from '../../../utils/api';
import { regression, smoke } from '../../../utils/tags';

/** Far above any id the public instance hands out; the instance resets regularly. */
const MISSING_ID = 987_654_321;

test.describe('Booking negative paths', () => {
  test.describe('authorisation', () => {
    test(
      'invalid token cannot update, patch or delete',
      { tag: [smoke, regression] },
      async ({ api, booking }) => {
        const intruder = api.withToken('not-a-real-token');
        const id = booking.bookingid;

        expect((await intruder.update(id, buildBooking())).status()).toBe(403);
        expect((await intruder.patch(id, { firstname: 'Hacked' })).status()).toBe(403);
        expect((await intruder.delete(id)).status()).toBe(403);

        // Status codes alone are not enough: prove nothing actually changed.
        expect(await expectJson(await api.get(id), 200, BookingSchema)).toEqual(booking.booking);
      },
    );

    test(
      'missing token cannot delete',
      { tag: [regression] },
      async ({ anonymousApi, booking }) => {
        expect((await anonymousApi.delete(booking.bookingid)).status()).toBe(403);
      },
    );

    test(
      'wrong credentials do not yield a token',
      { tag: [regression] },
      async ({ anonymousApi }) => {
        const response = await anonymousApi.auth({ username: 'admin', password: 'wrong' });

        // Quirk: the API signals bad credentials with 200 + a reason instead of 401.
        expect(response.status()).toBe(200);
        expect(await response.json()).toEqual({ reason: 'Bad credentials' });
      },
    );
  });

  test.describe('validation', () => {
    test(
      'create with missing required fields is rejected',
      { tag: [regression] },
      async ({ api, bookings }) => {
        test.info().annotations.push({
          type: 'issue',
          description: 'API returns 500 instead of 400 for an invalid payload.',
        });

        const response = await api.create({ firstname: 'OnlyAFirstName' });
        await bookings.track(response); // cleans up if the API ever wrongly accepts it

        // Guard the important property (the request is rejected) without pinning the wrong
        // status code (500) into the contract.
        expect(response.ok(), await response.text()).toBe(false);
        expect(response.status()).toBeGreaterThanOrEqual(400);
      },
    );

    test(
      'PUT with an incomplete body is rejected and leaves data intact',
      { tag: [regression] },
      async ({ api, booking }) => {
        const response = await api.update(booking.bookingid, { firstname: 'Partial' });

        expect(response.status()).toBe(400);
        expect(await expectJson(await api.get(booking.bookingid), 200, BookingSchema)).toEqual(
          booking.booking,
        );
      },
    );
  });

  test.describe('non-existent booking', () => {
    test('GET returns 404', { tag: [smoke, regression] }, async ({ api }) => {
      expect((await api.get(MISSING_ID)).status()).toBe(404);
    });

    test('PUT, PATCH and DELETE do not succeed', { tag: [regression] }, async ({ api }) => {
      // The API answers 405 here rather than 404; what matters is that nothing "succeeds".
      for (const response of [
        await api.update(MISSING_ID, buildBooking()),
        await api.patch(MISSING_ID, { firstname: 'Ghost' }),
        await api.delete(MISSING_ID),
      ]) {
        expect(response.ok(), `${response.url()} -> ${response.status()}`).toBe(false);
      }
    });
  });
});
