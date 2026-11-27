import { envOr } from './env';

/**
 * Single source of truth for every application under test.
 *
 * playwright.config.ts turns each entry into a Playwright project, so onboarding a new app is:
 * add an entry here, add page objects + a fixture, add specs under the folder named in `testMatch`.
 */

export type AppKind = 'ui' | 'api';
export type Tag = '@smoke' | '@regression';

export interface AppConfig {
  /** Used in project names (`<kind>-<name>`) and for `APP=<name>` filtering. */
  readonly name: string;
  readonly kind: AppKind;
  readonly baseURL: string;
  /** Globs relative to /tests. */
  readonly testMatch: readonly string[];
  /** Login roles the app supports. Empty for anonymous apps. */
  readonly roles: readonly string[];
  /** Tags used by this app's tests; documented here so CI and humans know what is selectable. */
  readonly tags: readonly Tag[];
  /** Attribute that `getByTestId()` reads for this app. */
  readonly testIdAttribute?: string;
  /** Default request headers (API apps). */
  readonly extraHTTPHeaders?: Readonly<Record<string, string>>;
  /** Per-app overrides (ms), e.g. for a slow free-tier backend. Defaults live in playwright.config.ts. */
  readonly testTimeout?: number;
  /** Also bounds each API request made through Playwright's `request`. */
  readonly actionTimeout?: number;
}

/** `as const satisfies` keeps literal types (role names) while still checking the shape. */
export const apps = {
  saucedemo: {
    name: 'saucedemo',
    kind: 'ui',
    baseURL: envOr('SAUCEDEMO_BASE_URL', 'https://www.saucedemo.com'),
    testMatch: ['ui/saucedemo/**/*.spec.ts', 'triage/**/*.spec.ts'],
    roles: ['standard_user', 'locked_out_user', 'problem_user', 'performance_glitch_user'],
    tags: ['@smoke', '@regression'],
    testIdAttribute: 'data-test',
  },
  todomvc: {
    name: 'todomvc',
    kind: 'ui',
    // Trailing slash matters: relative goto('') must resolve inside /todomvc/.
    baseURL: envOr('TODOMVC_BASE_URL', 'https://demo.playwright.dev/todomvc/'),
    testMatch: ['ui/todomvc/**/*.spec.ts'],
    roles: [],
    tags: ['@smoke', '@regression'],
    testIdAttribute: 'data-testid',
  },
  'restful-booker': {
    name: 'restful-booker',
    kind: 'api',
    baseURL: envOr('RESTFUL_BOOKER_BASE_URL', 'https://restful-booker.herokuapp.com'),
    testMatch: ['api/restful-booker/**/*.spec.ts'],
    roles: ['admin'],
    tags: ['@smoke', '@regression'],
    extraHTTPHeaders: { Accept: 'application/json' },
    // Free Heroku dyno: the first request after it sleeps can take 10s+.
    testTimeout: 90_000,
    actionTimeout: 30_000,
  },
} as const satisfies Record<string, AppConfig>;

export type AppName = keyof typeof apps;
export type SauceDemoRole = (typeof apps.saucedemo.roles)[number];

const appNames = Object.keys(apps) as AppName[];

function isAppName(value: string): value is AppName {
  return (appNames as string[]).includes(value);
}

/** Resolves `APP=saucedemo,todomvc` (or unset = all) into app configs. Fails fast on typos. */
export function selectedApps(selection = process.env.APP): AppConfig[] {
  if (!selection?.trim()) return appNames.map((n) => apps[n]);
  return selection.split(',').map((raw) => {
    const name = raw.trim();
    if (!isAppName(name)) {
      throw new Error(`Unknown APP "${name}". Known apps: ${appNames.join(', ')}`);
    }
    return apps[name];
  });
}

export const projectName = (app: AppConfig): string => `${app.kind}-${app.name}`;
