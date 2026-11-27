import { expect, test } from '../../../fixtures/saucedemo';
import { sauceUser } from '../../../test-data/saucedemo';
import { formatPrice } from '../../../utils/money';
import { regression, roleTag } from '../../../utils/tags';

/**
 * performance_glitch_user is slow by design (~5s on login and on sorting).
 * Instead of raising global timeouts for every test, only the steps known to be slow get a
 * larger, explicit budget. Everything else still runs under the normal 5s/10s defaults, so a
 * *new* slowdown elsewhere would still be caught.
 */
const SLOW_STEP = { timeout: 20_000 };

test.use({ role: null });

test(
  'performance glitch user can log in and sort despite slow responses',
  { tag: [regression, roleTag('performance_glitch_user')] },
  async ({ loginPage, inventoryPage }) => {
    test.slow(); // triples this test's own timeout only

    await loginPage.goto();
    await loginPage.login(sauceUser('performance_glitch_user'));
    await inventoryPage.expectLoaded(SLOW_STEP);

    const expected = (await inventoryPage.prices()).sort((a, b) => b - a).map(formatPrice);
    await inventoryPage.sortBy('priceDesc', SLOW_STEP);
    await expect(inventoryPage.itemPrices).toHaveText(expected, SLOW_STEP);
  },
);
