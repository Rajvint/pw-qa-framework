import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from '../BasePage';
import { Header } from './Header';

export class CartPage extends BasePage {
  protected readonly path = '/cart.html';
  readonly header: Header;
  readonly itemNames: Locator;
  readonly checkoutButton: Locator;

  constructor(page: Page) {
    super(page);
    this.header = new Header(page);
    this.itemNames = page.getByTestId('inventory-item-name');
    this.checkoutButton = page.getByRole('button', { name: 'Checkout' });
  }

  priceOf(name: string): Locator {
    return this.page
      .getByTestId('inventory-item')
      .filter({ has: this.page.getByText(name, { exact: true }) })
      .getByTestId('inventory-item-price');
  }

  async expectItems(names: readonly string[]): Promise<void> {
    await expect(this.itemNames).toHaveText([...names]);
  }

  async checkout(): Promise<void> {
    await this.checkoutButton.click();
  }
}
