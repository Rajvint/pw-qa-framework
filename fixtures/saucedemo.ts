import { test as base, selectors } from '@playwright/test';
import { apps, type SauceDemoRole } from '../config/apps';
import { LoginPage } from '../pages/saucedemo/LoginPage';
import { InventoryPage } from '../pages/saucedemo/InventoryPage';
import { CartPage } from '../pages/saucedemo/CartPage';
import {
  CheckoutCompletePage,
  CheckoutInfoPage,
  CheckoutOverviewPage,
} from '../pages/saucedemo/CheckoutPages';
import { sauceUser } from '../test-data/saucedemo';
import { AuthStateCache } from './auth-state-cache';

/** A locked-out user can never hold a session, so the type system forbids asking for one. */
export type SessionRole = Exclude<SauceDemoRole, 'locked_out_user'>;

interface Options {
  /**
   * Who the test runs as. `null` = logged out (fresh context).
   * Set per file/describe with `test.use({ role: 'problem_user' })`.
   */
  role: SessionRole | null;
}

interface Pages {
  loginPage: LoginPage;
  inventoryPage: InventoryPage;
  cartPage: CartPage;
  checkoutInfoPage: CheckoutInfoPage;
  checkoutOverviewPage: CheckoutOverviewPage;
  checkoutCompletePage: CheckoutCompletePage;
}

interface WorkerFixtures {
  sauceSessions: AuthStateCache<SessionRole>;
}

export const test = base.extend<Options & Pages, WorkerFixtures>({
  role: ['standard_user', { option: true }],

  sauceSessions: [
    async ({ browser }, use, workerInfo) => {
      const { baseURL } = workerInfo.project.use;
      // getByTestId() inside the login helper runs outside a test context, so set the attribute
      // explicitly (each worker only ever runs one project, so this cannot leak between apps).
      selectors.setTestIdAttribute(apps.saucedemo.testIdAttribute);
      await use(
        new AuthStateCache<SessionRole>(
          browser,
          async (context, role) => {
            const loginPage = new LoginPage(await context.newPage());
            await loginPage.goto();
            await loginPage.login(sauceUser(role));
            const page = loginPage.page;
            // performance_glitch_user takes ~5s to log in; give login its own budget so the
            // global timeouts stay tight for everyone else.
            await new InventoryPage(page).expectLoaded({ timeout: 20_000 });
          },
          { baseURL },
        ),
      );
    },
    { scope: 'worker' },
  ],

  // Override Playwright's built-in option: every context in the test starts with the role's session.
  storageState: async ({ role, sauceSessions }, use) => {
    await use(role ? await sauceSessions.get(role) : { cookies: [], origins: [] });
  },

  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  inventoryPage: async ({ page }, use) => use(new InventoryPage(page)),
  cartPage: async ({ page }, use) => use(new CartPage(page)),
  checkoutInfoPage: async ({ page }, use) => use(new CheckoutInfoPage(page)),
  checkoutOverviewPage: async ({ page }, use) => use(new CheckoutOverviewPage(page)),
  checkoutCompletePage: async ({ page }, use) => use(new CheckoutCompletePage(page)),
});

export { expect } from '@playwright/test';
