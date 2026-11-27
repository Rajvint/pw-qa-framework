import { defineConfig, devices, type Project } from '@playwright/test';
import { projectName, selectedApps, type AppConfig } from './config/apps';
import { isCI, sharedContext, slowMo } from './config/env';

// Watching mode (SLOWMO and/or SHARED_CONTEXT): visible browser, one test at a time.
const demoMode = slowMo > 0 || sharedContext;
// Every action is delayed under SLOWMO, so give each test proportionally more time.
const timeoutScale = slowMo > 0 ? 4 : 1;

/** One Playwright project per app; UI apps get a browser, API apps don't. */
function toProject(app: AppConfig): Project {
  return {
    name: projectName(app),
    testMatch: [...app.testMatch],
    ...(app.testTimeout ? { timeout: app.testTimeout * timeoutScale } : {}),
    use: {
      ...(app.kind === 'ui' ? devices['Desktop Chrome'] : {}),
      baseURL: app.baseURL,
      ...(app.testIdAttribute ? { testIdAttribute: app.testIdAttribute } : {}),
      ...(app.extraHTTPHeaders ? { extraHTTPHeaders: { ...app.extraHTTPHeaders } } : {}),
      ...(app.actionTimeout ? { actionTimeout: app.actionTimeout } : {}),
    },
  };
}

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: isCI,
  // Retries are a safety net for the network, not a fix for flaky tests: a test that only passes
  // on retry is reported as "flaky" in the HTML report and should be investigated.
  retries: isCI ? 2 : 0,
  workers: isCI ? 2 : demoMode ? 1 : undefined,
  timeout: 30_000 * timeoutScale,
  expect: { timeout: 5_000 },
  // CI: one blob per matrix job (named per app so they don't overwrite each other when merged
  // into a single HTML report). Locally: HTML report straight away.
  reporter: isCI
    ? [['blob', { fileName: `report-${process.env.APP || 'all'}.zip` }], ['github'], ['list']]
    : [['html', { open: 'never' }], ['list']],
  use: {
    actionTimeout: 10_000,
    navigationTimeout: 15_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    ...(demoMode ? { headless: false, launchOptions: { slowMo } } : {}),
    // Playwright only reuses the context when video recording is off.
    ...(sharedContext ? { reuseContext: true, video: 'off' as const } : {}),
  },
  projects: selectedApps().map(toProject),
});
