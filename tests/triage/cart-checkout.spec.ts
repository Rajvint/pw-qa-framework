/**
 * Corrected version of the flaky spec from the junior PR (see docs/TRIAGE.md).
 *
 * What changed, in short:
 *  - No shared module state and no serial mode: each test builds its own state and can run
 *    alone, in any order, in parallel, and on retry in a fresh worker.
 *  - Login comes from the role fixture (once per worker via storageState), not the UI each time.
 *  - The product is chosen by name, not by DOM position; locators use data-test ids / roles.
 *  - No waitForTimeout and no force: web-first assertions wait for exactly what we need.
 *  - Every test asserts on the page, including that checkout actually opened.
 */
import { expect, test } from '../../fixtures/saucedemo';
import { formatPrice } from '../../utils/money';
import { products } from '../../test-data/saucedemo';
import { regression, roleTag } from '../../utils/tags';

const { backpack } = products;

test.describe('Cart (triage fix)', { tag: [regression, roleTag('standard_user')] }, () => {
  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.goto();
  });

  test('adding an item updates the cart badge', async ({ inventoryPage }) => {
    await inventoryPage.addToCart(backpack.name);

    await inventoryPage.header.expectCartCount(1);
  });

  test('cart shows the added item with its price and opens checkout', async ({
    inventoryPage,
    cartPage,
    checkoutInfoPage,
  }) => {
    await inventoryPage.addToCart(backpack.name);
    await inventoryPage.header.openCart();

    await cartPage.expectItems([backpack.name]);
    await expect(cartPage.priceOf(backpack.name)).toHaveText(formatPrice(backpack.price));

    await cartPage.checkout();
    await checkoutInfoPage.expectOnPage();
    await cartPage.header.expectCartCount(1);
  });
});
