import path from 'node:path';
import dotenv from 'dotenv';

// Load .env once, from the repo root. Real environment variables (CI secrets) always win.
dotenv.config({ path: path.resolve(__dirname, '..', '.env'), quiet: true });

/** Non-secret value with a default, e.g. a base URL that can be pointed at another environment. */
export function envOr(name: string, fallback: string): string {
  const value = process.env[name]?.trim();
  return value ? value : fallback;
}

/**
 * Secret value with no default. Read lazily (only when a test actually needs it) so that,
 * for example, TodoMVC tests can run on a machine that has no Sauce Demo password configured.
 */
export function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(
      `Missing required environment variable "${name}". ` +
        `Add it to .env locally (see .env.example) or to the CI secrets.`,
    );
  }
  return value;
}

export const isCI = !!process.env.CI;

/**
 * Demo mode for watching tests like a person would: `SLOWMO=800` (ms per browser action).
 * Opens a visible browser, runs one test at a time and stretches timeouts to match.
 * Never set in CI.
 */
export const slowMo = isCI ? 0 : Math.max(0, Number(process.env.SLOWMO) || 0);

/**
 * Watch mode: `SHARED_CONTEXT=1` keeps ONE browser window open and runs the tests in it one
 * after another, using Playwright's built-in `reuseContext`. Between tests Playwright clears
 * cookies and storage and re-applies the test's role session, so specs stay independent.
 * Local only; CI always uses a fresh context per test.
 */
export const sharedContext = !isCI && ['1', 'true'].includes(process.env.SHARED_CONTEXT ?? '');
