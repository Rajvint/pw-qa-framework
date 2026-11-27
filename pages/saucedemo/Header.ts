import { expect, type Locator, type Page } from '@playwright/test';

/** Header shared by every logged-in Sauce Demo page (composition, not inheritance). */
export class Header {
  readonly cartLink: Locator;
  readonly cartBadge: Locator;
  readonly title: Locator;

  constructor(page: Page) {
    this.cartLink = page.getByTestId('shopping-cart-link');
    this.cartBadge = page.getByTestId('shopping-cart-badge');
    this.title = page.getByTestId('title');
  }

  async openCart(): Promise<void> {
    await this.cartLink.click();
  }

  /** 0 means "no badge at all", which is how the app renders an empty cart. */
  async expectCartCount(count: number): Promise<void> {
    if (count === 0) await expect(this.cartBadge).toBeHidden();
    else await expect(this.cartBadge).toHaveText(String(count));
  }
}
