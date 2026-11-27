import { test } from '../../../fixtures/saucedemo';
import { messages } from '../../../test-data/saucedemo';
import { regression, smoke } from '../../../utils/tags';

test.use({ role: null });

test(
  'protected pages redirect to login when logged out',
  { tag: [smoke, regression] },
  async ({ page, loginPage }) => {
    for (const path of ['/inventory.html', '/cart.html', '/checkout-step-two.html']) {
      await test.step(path, async () => {
        await page.goto(path);
        await loginPage.expectError(messages.loggedOutAccess(path));
      });
    }
  },
);
