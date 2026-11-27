import { test } from '../../../fixtures/saucedemo';
import { invalidUser, messages, sauceUser } from '../../../test-data/saucedemo';
import { regression, roleTag, smoke } from '../../../utils/tags';

// Login is the thing under test here, so these tests start logged out.
test.use({ role: null });

test.describe('Login', () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.goto();
  });

  test(
    'standard user lands on the inventory',
    { tag: [smoke, regression, roleTag('standard_user')] },
    async ({ loginPage, inventoryPage }) => {
      await loginPage.login(sauceUser('standard_user'));
      await inventoryPage.expectLoaded();
    },
  );

  test('unknown credentials are rejected', { tag: [regression] }, async ({ loginPage }) => {
    await loginPage.login(invalidUser);
    await loginPage.expectError(messages.invalidCredentials);
  });

  test(
    'locked-out user is refused with a clear message',
    { tag: [smoke, regression, roleTag('locked_out_user')] },
    async ({ loginPage }) => {
      await loginPage.login(sauceUser('locked_out_user'));
      await loginPage.expectError(messages.lockedOut);
    },
  );
});
