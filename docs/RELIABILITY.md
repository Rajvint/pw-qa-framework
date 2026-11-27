# Reliability challenge

Command: `npx playwright test --repeat-each=5 --workers=4` (also `npm run test:reliability`)

**Result (local, Windows 11, Chromium, 2026-11-27): 175 / 175 passed in 2.0 min.** 35 tests × 5
repeats across all three projects, no retries (local runs use `retries: 0`), no failures and no
flaky results. The six `problem_user` tests count as passed because they are expected failures
(`test.fail()`).

## Problems found while building, before the challenge run

Two real problems came up during development. Both were fixed before the run above:

| Symptom                                                                 | Root cause                                                                                                                        | Change                                                                                                                                             |
| ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Every test that used a logged-in role timed out in `beforeEach`.        | The session-cache login opened a new page and filled the form **without navigating to the login page** (it was on `about:blank`). | Added `loginPage.goto()` before logging in ([`fixtures/saucedemo.ts`](../fixtures/saucedemo.ts)).                                                  |
| 8 API tests timed out on `POST /auth` after 10 s on the first full run. | API requests inherit the global `actionTimeout` (10 s). The Restful-Booker free dyno can take longer than that to wake up.        | Added per-app `actionTimeout: 30s` / `testTimeout: 90s` for Restful-Booker only, in [`config/apps.ts`](../config/apps.ts). UI timeouts stay tight. |

## Risks designed against

- **Shared state between tests.** Every test builds its own data: fresh browser context, cart
  set up in `beforeEach`, a new booking per test. No module variables and no `serial` mode, so
  any test can run alone, in any order, on any worker.
- **Login cost and races.** Each role logs in once per worker. The storage state is cached
  **in memory** (no shared `.auth/*.json` files for parallel workers to overwrite), and
  concurrent requests for the same role share one login promise.
- **Session expiry.** Sauce Demo's session cookie lasts only 10 minutes. The cache logs in again
  when less than 2 minutes remain, so long runs (repeat-each, slow CI) never get a stale
  session. _Not exercised by this 2-minute run; it's a guard for longer runs._
- **Timing.** No `waitForTimeout`, no `force`, and lint rules that block both. Every check is a
  retrying web-first assertion. The one place that reads values (`prices()`, to build the
  expected sort order) runs only after `toHaveCount(6)` has confirmed the list is rendered.
- **Slow user.** `performance_glitch_user` gets a larger timeout only on the two steps known to
  be slow (login, sort), plus `test.slow()` for that one test. Global timeouts stay tight, so a
  new slowdown elsewhere still fails.
- **Shared public API data.** Restful-Booker is shared and resets often. Test data uses unique
  names (`Auto-<uuid>`), tests never read data they didn't create, and tokens are fetched per
  test instead of cached across a reset. Fixture teardown deletes what the test created even
  if the test failed, and accepts 404/405 if the booking is already gone.
- **Expected failures that "pass" for the wrong reason.** A `test.fail()` test also passes if
  its locator is wrong. I ran the six problem_user checks as `standard_user`: all six passed,
  so the failures are caused by the bugs and not by the tests.

## Remaining risks

- Both public sites can go down or be rate-limited. CI retries (2) absorb short network
  problems, and the HTML report marks any test that passed only on retry as **flaky**, so it
  can't be silently ignored.
- The run was on one machine with Chromium only. CI on Linux runners and other browsers could
  surface timing differences that this run didn't.
