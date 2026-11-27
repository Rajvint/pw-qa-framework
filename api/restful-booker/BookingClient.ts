import type { APIRequestContext, APIResponse } from '@playwright/test';
import { AuthTokenSchema, type Booking } from './schemas';
import type { Credentials } from '../../utils/types';

/**
 * Thin, reusable client for Restful-Booker.
 *
 * Methods return the raw APIResponse so the same client serves positive tests (assert 200 +
 * schema) and negative tests (assert 403/404/...). Status handling lives in the tests, where
 * the expectation is visible; parsing lives in `utils/api.ts`.
 *
 * Auth: the API takes the token as a `Cookie: token=<value>` header on PUT/PATCH/DELETE.
 * The client is immutable; `withToken()` returns a new client, which is what makes
 * "invalid token" tests a one-liner without mutating shared state.
 */
export class BookingClient {
  constructor(
    private readonly request: APIRequestContext,
    private readonly token?: string,
  ) {}

  /** Exchanges credentials for a token. The API answers 200 even for bad credentials. */
  static async authenticate(request: APIRequestContext, creds: Credentials): Promise<string> {
    const response = await request.post('auth', { data: creds });
    if (!response.ok()) {
      throw new Error(`POST /auth failed: ${response.status()} ${await response.text()}`);
    }
    const body: unknown = await response.json();
    const parsed = AuthTokenSchema.safeParse(body);
    if (!parsed.success) {
      throw new Error(`POST /auth did not return a token: ${JSON.stringify(body)}`);
    }
    return parsed.data.token;
  }

  withToken(token: string | undefined): BookingClient {
    return new BookingClient(this.request, token);
  }

  auth(creds: Credentials): Promise<APIResponse> {
    return this.request.post('auth', { data: creds });
  }

  ping(): Promise<APIResponse> {
    return this.request.get('ping');
  }

  list(filter: Partial<Pick<Booking, 'firstname' | 'lastname'>> = {}): Promise<APIResponse> {
    return this.request.get('booking', { params: filter });
  }

  get(id: number): Promise<APIResponse> {
    return this.request.get(`booking/${id}`);
  }

  /** `data` is `unknown` on purpose: negative tests need to send invalid payloads. */
  create(data: Booking | Record<string, unknown>): Promise<APIResponse> {
    return this.request.post('booking', { data });
  }

  update(id: number, data: Booking | Record<string, unknown>): Promise<APIResponse> {
    return this.request.put(`booking/${id}`, { data, headers: this.authHeaders() });
  }

  patch(id: number, data: Partial<Booking>): Promise<APIResponse> {
    return this.request.patch(`booking/${id}`, { data, headers: this.authHeaders() });
  }

  delete(id: number): Promise<APIResponse> {
    return this.request.delete(`booking/${id}`, { headers: this.authHeaders() });
  }

  private authHeaders(): Record<string, string> {
    return this.token ? { Cookie: `token=${this.token}` } : {};
  }
}
