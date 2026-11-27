import { expect, test } from '../../../fixtures/saucedemo';
import { checkoutInfo, products } from '../../../test-data/saucedemo';
import { regression, roleTag } from '../../../utils/tags';

/**
 * Known defects for `problem_user`, found by exploratory testing on 2026-11-27.
 *
 * Each test asserts the CORRECT behaviour and is marked `test.fail()`, so:
 *  - the suite stays green while the bug exists (an "expected failure"), and
 *  - the moment a bug is fixed the test passes, Playwright reports it as an unexpected pass,
 *    and we know to remove the marker. The bug can never silently disappear from view.
 *
 * The `issue` annotation shows up in the HTML report next to each test.
 */
test.use({ role: 'problem_user' });

const knownBug = (description: string) => {
  test.info().annotations.push({ type: 'issue', description });
  test.fail(true, description);
};

test.describe('problem_user known defects', { tag: [regression, roleTag('problem_user')] }, () => {
  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.goto();
    await inventoryPage.expectLoaded();
  });

  test('BUG-1: every product shows the same broken image', async ({ inventoryPage }) => {
    knownBug('All six product images point at the same "sl-404" placeholder.');
    const sources = await inventoryPage.itemImages.evaluateAll((imgs) =>
      imgs.map((img) => img.getAttribute('src')),
    );
    expect(new Set(sources).size).toBe(sources.length);
  });

  test('BUG-2: sorting Z to A does not reorder the list', async ({ inventoryPage }) => {
    knownBug('Selecting "Name (Z to A)" leaves products in A-Z order.');
    const expected = (await inventoryPage.itemNames.allTextContents()).sort().reverse();
    await inventoryPage.sortBy('nameDesc');
    await expect(inventoryPage.itemNames).toHaveText(expected);
  });

  test('BUG-3: some products cannot be added to the cart', async ({ inventoryPage }) => {
    knownBug('"Add to cart" on the Bolt T-Shirt does nothing (also Fleece Jacket, Red T-Shirt).');
    await inventoryPage.addToCart(products.boltTShirt.name);
    await inventoryPage.header.expectCartCount(1);
  });

  test('BUG-4: some products cannot be removed from the inventory page', async ({
    inventoryPage,
  }) => {
    knownBug('"Remove" on the Backpack does nothing; badge and button stay unchanged.');
    await inventoryPage.addToCart(products.backpack.name);
    await inventoryPage.header.expectCartCount(1);
    await inventoryPage.removeFromCart(products.backpack.name);
    await inventoryPage.header.expectCartCount(0);
  });

  test('BUG-5: product links open the wrong product', async ({ inventoryPage, page }) => {
    knownBug('Clicking "Sauce Labs Backpack" opens the Fleece Jacket details page.');
    await inventoryPage.openProduct(products.backpack.name);
    await expect(page.getByTestId('inventory-item-name')).toHaveText(products.backpack.name);
  });

  test('BUG-6: typing a last name overwrites the first name at checkout', async ({
    checkoutInfoPage,
  }) => {
    knownBug('Last Name input writes into First Name; Last Name stays empty.');
    await checkoutInfoPage.goto();
    await checkoutInfoPage.fillForm(checkoutInfo);
    await expect(checkoutInfoPage.firstName).toHaveValue(checkoutInfo.firstName);
    await expect(checkoutInfoPage.lastName).toHaveValue(checkoutInfo.lastName);
  });
});
