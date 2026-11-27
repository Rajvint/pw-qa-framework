# Playwright QA framework

A Playwright + TypeScript (strict) framework that tests three public apps from one codebase:

| App                                                    | Project              | What is covered                                                                                                   |
| ------------------------------------------------------ | -------------------- | ----------------------------------------------------------------------------------------------------------------- |
| [Sauce Demo](https://www.saucedemo.com)                | `ui-saucedemo`       | Login, inventory, cart and checkout, access control, slow user, known `problem_user` defects, plus the triage fix |
| [TodoMVC](https://demo.playwright.dev/todomvc)         | `ui-todomvc`         | Add, complete and filter, rename, clear completed and persistence                                                 |
| [Restful-Booker](https://restful-booker.herokuapp.com) | `api-restful-booker` | Full CRUD (PUT and PATCH), auth, validation, not-found, schema checks                                             |

35 tests in total. Docs: [TRIAGE](docs/TRIAGE.md) · [RELIABILITY](docs/RELIABILITY.md) · [AI_USAGE](docs/AI_USAGE.md)

**CI:** ![Playwright](../../actions/workflows/playwright.yml/badge.svg)
<!-- TODO after the first push: replace with a link to a green run, e.g.
     https://github.com/<you>/<repo>/actions/runs/<id>, or add a screenshot under docs/. -->

---

## Setup (under 5 minutes)

Requires Node 18+ (CI uses 22).

```bash
npm ci
npx playwright install chromium
cp .env.example .env
```

Fill in the three secrets in `.env`. The values are the public demo credentials shown on the
Sauce Demo login page and in the Restful-Booker API docs:

```dotenv
SAUCEDEMO_PASSWORD=...
RESTFUL_BOOKER_USERNAME=...
RESTFUL_BOOKER_PASSWORD=...
```

`.env` is git-ignored. In CI the same names come from **GitHub Actions secrets** (Settings →
Secrets and variables → Actions). Base URLs have defaults in `config/apps.ts`, and you can
override them with `SAUCEDEMO_BASE_URL`, `TODOMVC_BASE_URL` or `RESTFUL_BOOKER_BASE_URL` to
target another environment.

```bash
npm test          # everything
npm run report    # open the HTML report
```

## Running a subset

| By            | Command                                                                                                                       |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| **Tag**       | `npm run test:smoke` · `npm run test:regression` · `npx playwright test --grep @smoke`                                        |
| **App**       | `APP=todomvc npx playwright test` · `APP=saucedemo,restful-booker npx playwright test` · `npm run test:todomvc`               |
| **Project**   | `npx playwright test --project=ui-saucedemo` · `npm run test:ui` (= `--project=ui-*`) · `npm run test:api`                    |
| **Role**      | `npx playwright test --grep @role:problem_user` (also `standard_user`, `locked_out_user`, `performance_glitch_user`, `admin`) |
| **Combined**  | `APP=saucedemo npx playwright test --grep "@smoke" --grep-invert @role:problem_user`                                          |
| Reliability   | `npm run test:reliability` (`--repeat-each=5 --workers=4`)                                                                    |
| Watch (demo)  | `npm run test:demo` — visible browser, one test at a time, 800 ms per action. Any speed: `SLOWMO=300 npx playwright test`     |
| Static checks | `npm run check` (tsc + ESLint + Prettier) · `npm run lint:fix` · `npm run format`                                             |

On Windows PowerShell set the variable first: `$env:APP='todomvc'; npx playwright test`, or use
the `npm run test:<app>` scripts, which use `cross-env`.

An unknown `APP` fails fast: `Unknown APP "x". Known apps: saucedemo, todomvc, restful-booker`.

## Layout

```
config/          apps.ts: typed registry of apps (URL, kind, roles, tags, test-id attribute, timeouts)
                 env.ts: .env loading; secrets are read lazily and fail with a clear message
pages/           page objects. BasePage plus one folder per app (saucedemo/, todomvc/)
api/             API clients and zod schemas (restful-booker/)
fixtures/        typed test fixtures per app; auth-state-cache.ts (per-worker login)
test-data/       test data: products, messages, booking builder
utils/           tags, money helpers, expectJson (status + schema in one step)
tests/ui/<app>/  UI specs   tests/api/<app>/  API specs   tests/triage/  corrected junior spec
docs/            TRIAGE.md, RELIABILITY.md, AI_USAGE.md
.github/workflows/playwright.yml
```

## Design decisions

- **Config-driven projects.** `playwright.config.ts` doesn't know about any particular app.
  It maps each entry of `config/apps.ts` to a project (`<kind>-<name>`) with that app's
  `baseURL`, `testIdAttribute` (`data-test` vs `data-testid`), headers and timeout overrides.
  `APP=` filters the list. The registry uses `as const satisfies`, so role names stay literal
  types: `test.use({ role: 'standard_usr' })` is a compile error.
- **Role fixture with per-worker sessions.** `test.use({ role })` picks the user, and
  `role: null` means logged out. The built-in `storageState` fixture is overridden to come from
  a worker-scoped `AuthStateCache`, which logs each role in through the UI **once per worker**.
  It keeps the state in memory (no files for workers to fight over) and refreshes it before
  Sauce Demo's 10-minute cookie expires. `locked_out_user` is excluded from the role type,
  since it can never have a session.
- **Page objects expose locators and intent-level actions.** Locators are role, test-id or
  label based. Products are found by name, never by position. Tests decide _what_ to assert;
  small `expectX()` helpers exist only for checks that are reused (cart badge, error banner).
  Shared UI uses composition (`Header`) rather than deep inheritance.
- **Web-first assertions only.** No `waitForTimeout` and no `force`. ESLint enforces both, plus
  `no-floating-promises` (a missing `await` is a classic source of flakiness).
- **Slow user without slow globals.** Only the slow steps of the `performance_glitch_user`
  test get a 20 s budget. Global timeouts stay at 5 s expect / 10 s action / 30 s test.
- **Known bugs are visible, not red.** `problem-user.spec.ts` asserts _correct_ behaviour,
  marks each case `test.fail()` and adds an `issue` annotation. When a bug is fixed, the test
  reports an unexpected pass, so the marker gets removed. I checked that each assertion passes
  for `standard_user`, which shows the expected failures come from the bugs and not from
  broken locators.
- **API client returns raw responses.** That way the same client serves positive and negative
  tests. `expectJson(res, status, schema)` checks the status and validates the body with
  **zod** in one call. Types are inferred from the schemas, so they can't drift apart.
  `withToken()` returns a new client, which makes "invalid token" tests a one-liner.
- **Test data you own and clean up.** The `bookings` fixture creates data with unique names and
  deletes everything it created in teardown, which runs even when the test fails. Tests never
  depend on data already in the shared, regularly reset API.
- **Documented API quirks instead of hiding them.** Delete returns `201`, bad credentials return
  `200 {reason}`, and not-found PUT/DELETE return `405`. An invalid create returns `500`, which
  is a defect: the test asserts "rejected (≥ 400)" and annotates the issue, rather than
  locking `500` into the contract.

## CI ([`.github/workflows/playwright.yml`](.github/workflows/playwright.yml))

- **Triggers:** pull requests and pushes to `main` run `@smoke`; the **nightly** schedule
  (02:00 UTC) runs everything; manual runs let you choose `smoke` or `all`.
- `static-checks` job (typecheck, ESLint, Prettier), then a **matrix job per app**. The app
  list mirrors `config/apps.ts`, and the API job skips the browser install entirely.
- **Caching:** npm through `setup-node`; Playwright browsers keyed by Playwright version.
- **Reporting:** each job uploads a blob report, and a `report` job merges them into one
  **HTML report** artifact (`playwright-html-report`, with traces and screenshots of failures
  embedded). Raw `test-results/` (traces, screenshots, videos) are uploaded when a job fails.
  CI uses `retries: 2`, and tests that pass only on retry show as _flaky_ in the report.
- **Before the first run, add the secrets** `SAUCEDEMO_PASSWORD`, `RESTFUL_BOOKER_USERNAME`
  and `RESTFUL_BOOKER_PASSWORD` to the repository.

## Onboarding a third app

Example: an app called `shop`.

1. **Register it** in `config/apps.ts`: `name`, `kind` (`ui`/`api`), `baseURL` via
   `envOr('SHOP_BASE_URL', '<default>')`, `testMatch: ['ui/shop/**/*.spec.ts']`, `roles`,
   `tags`, and `testIdAttribute` if it isn't `data-testid`. The project `ui-shop` now exists
   and `APP=shop` works. No change to `playwright.config.ts` is needed.
2. **Secrets** (if any): add the names to `.env.example`, read them with `requireEnv()` in
   `test-data/`, and add them as GitHub secrets.
3. **Page objects** in `pages/shop/`, extending `BasePage` (set `path`, expose locators and
   actions). For an API, add a client and zod schemas in `api/shop/`.
4. **Fixture** in `fixtures/shop.ts`: `base.extend<...>()` with the page objects. For logins,
   reuse `AuthStateCache` with a role type and a login function, as Sauce Demo does.
5. **Specs** in `tests/ui/shop/`, importing `test`/`expect` from the new fixture and tagging
   them with `smoke`/`regression` (and `roleTag()`).
6. **CI:** add `shop` to the `matrix.app` list in the workflow.

## What I'd do with more time

- Cross-browser projects (Firefox, WebKit) and a mobile viewport, driven by a `browsers` field
  in the app config.
- Publish the merged HTML report to GitHub Pages and post a summary comment on PRs.
- Shard the Sauce Demo job once the suite grows, and add an `npm run test:changed`
  (`--only-changed`) for local loops.
- Contract tests generated from an OpenAPI spec for Restful-Booker (there isn't an official
  one), plus a small performance budget check (p95 response time) on the API.
- Visual regression snapshots for the `problem_user` image defect, and accessibility checks
  with `@axe-core/playwright`.
- A custom `expect.extend` matcher (`toMatchSchema`) in place of the `expectJson` helper, and
  automatic role tags derived from the fixture instead of tagging by hand.
