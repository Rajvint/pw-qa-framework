import { expect, test } from '../../../fixtures/saucedemo';
import { catalogSize, products } from '../../../test-data/saucedemo';
import { formatPrice } from '../../../utils/money';
import { regression, roleTag, smoke } from '../../../utils/tags';

test.describe('Inventory', { tag: [roleTag('standard_user')] }, () => {
  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.goto();
    await inventoryPage.expectLoaded();
    await expect(inventoryPage.items).toHaveCount(catalogSize);
  });

  test('sorts products by price, low to high', { tag: [regression] }, async ({ inventoryPage }) => {
    // Derive the expectation from what is rendered, so the test checks the *ordering logic*
    // rather than a hard-coded catalog.
    const expected = (await inventoryPage.prices()).sort((a, b) => a - b);

    await inventoryPage.sortBy('priceAsc');

    await expect(inventoryPage.itemPrices).toHaveText(expected.map(formatPrice));
  });

  test('sorts products by name, Z to A', { tag: [regression] }, async ({ inventoryPage }) => {
    const expected = (await inventoryPage.itemNames.allTextContents()).sort().reverse();

    await inventoryPage.sortBy('nameDesc');

    await expect(inventoryPage.itemNames).toHaveText(expected);
  });

  test(
    'adding and removing items keeps the cart badge and buttons in sync',
    { tag: [smoke, regression] },
    async ({ inventoryPage }) => {
      const { backpack, bikeLight } = products;
      const backpackCard = inventoryPage.item(backpack.name);

      await inventoryPage.addToCart(backpack.name);
      await inventoryPage.addToCart(bikeLight.name);
      await inventoryPage.header.expectCartCount(2);
      await expect(backpackCard.getByRole('button', { name: 'Remove' })).toBeVisible();

      await inventoryPage.removeFromCart(backpack.name);
      await inventoryPage.header.expectCartCount(1);
      await expect(backpackCard.getByRole('button', { name: 'Add to cart' })).toBeVisible();

      await inventoryPage.removeFromCart(bikeLight.name);
      await inventoryPage.header.expectCartCount(0);
    },
  );
});
