import { expect, type Browser, type BrowserContext } from '@playwright/test';

type StorageState = Awaited<ReturnType<BrowserContext['storageState']>>;

/**
 * Worker-scoped cache of logged-in storage states, one per role.
 *
 * - Each role logs in through the real UI at most once per worker (plus a refresh if the session
 *   is about to expire), then every test in that worker starts already authenticated.
 * - State is kept in memory, not on disk, so parallel workers never race on the same file.
 * - Sauce Demo's session cookie lives 10 minutes. A long run (e.g. --repeat-each) would otherwise
 *   hand tests an expired session, so states are refreshed when less than `minRemainingMs` is left.
 */
export class AuthStateCache<Role extends string> {
  private readonly states = new Map<Role, Promise<StorageState>>();

  constructor(
    private readonly browser: Browser,
    private readonly login: (context: BrowserContext, role: Role) => Promise<void>,
    private readonly contextOptions: Parameters<Browser['newContext']>[0] = {},
    private readonly minRemainingMs = 2 * 60_000,
  ) {}

  async get(role: Role): Promise<StorageState> {
    const cached = this.states.get(role);
    if (cached && this.isFresh(await cached)) return cached;

    // Store the promise (not the result) so concurrent requests for the same role share one login.
    const pending = this.create(role);
    this.states.set(role, pending);
    pending.catch(() => this.states.delete(role));
    return pending;
  }

  private async create(role: Role): Promise<StorageState> {
    const context = await this.browser.newContext(this.contextOptions);
    try {
      await this.login(context, role);
      const state = await context.storageState();
      expect(state.cookies.length, `login as "${role}" produced no session cookie`).toBeGreaterThan(
        0,
      );
      return state;
    } finally {
      await context.close();
    }
  }

  private isFresh(state: StorageState): boolean {
    const nowSec = Date.now() / 1000;
    return state.cookies.every(
      (c) => c.expires === -1 || c.expires - nowSec > this.minRemainingMs / 1000,
    );
  }
}
