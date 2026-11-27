import { expect, test } from '../../../fixtures/saucedemo';
import { checkoutInfo, messages, products } from '../../../test-data/saucedemo';
import { formatPrice, sumPrices } from '../../../utils/money';
import { regression, roleTag, smoke } from '../../../utils/tags';

test.describe('Cart and checkout', { tag: [roleTag('standard_user')] }, () => {
  const basket = [products.backpack, products.bikeLight];

  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.goto();
    for (const product of basket) await inventoryPage.addToCart(product.name);
    await inventoryPage.header.expectCartCount(basket.length);
    await inventoryPage.header.openCart();
  });

  test(
    'completes a purchase with correct totals',
    { tag: [smoke, regression] },
    async ({ cartPage, checkoutInfoPage, checkoutOverviewPage, checkoutCompletePage }) => {
      await cartPage.expectItems(basket.map((p) => p.name));
      for (const product of basket) {
        await expect(cartPage.priceOf(product.name)).toHaveText(formatPrice(product.price));
      }

      await cartPage.checkout();
      await checkoutInfoPage.submit(checkoutInfo);

      await checkoutOverviewPage.expectOnPage();
      await expect(checkoutOverviewPage.itemNames).toHaveText(basket.map((p) => p.name));
      const { subtotal, tax, total } = await checkoutOverviewPage.amounts();
      expect(subtotal).toBe(sumPrices(basket.map((p) => p.price)));
      expect(tax).toBeGreaterThan(0);
      expect(total).toBe(sumPrices([subtotal, tax]));

      await checkoutOverviewPage.finish();

      await checkoutCompletePage.expectOnPage();
      await expect(checkoutCompletePage.completeHeader).toHaveText(messages.orderComplete);
      await checkoutCompletePage.header.expectCartCount(0);
    },
  );

  test(
    'blocks checkout when first name is missing',
    { tag: [regression] },
    async ({ cartPage, checkoutInfoPage }) => {
      await cartPage.checkout();

      await checkoutInfoPage.submit({ ...checkoutInfo, firstName: undefined });

      await checkoutInfoPage.expectError(messages.firstNameRequired);
    },
  );
});
