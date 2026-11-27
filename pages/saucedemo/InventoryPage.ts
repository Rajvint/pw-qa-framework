import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from '../BasePage';
import { Header } from './Header';

export const sortOptions = {
  nameAsc: 'Name (A to Z)',
  nameDesc: 'Name (Z to A)',
  priceAsc: 'Price (low to high)',
  priceDesc: 'Price (high to low)',
} as const;
export type SortOption = keyof typeof sortOptions;

export class InventoryPage extends BasePage {
  protected readonly path = '/inventory.html';
  readonly header: Header;
  readonly list: Locator;
  readonly items: Locator;
  readonly itemNames: Locator;
  readonly itemPrices: Locator;
  readonly itemImages: Locator;
  readonly sortSelect: Locator;

  constructor(page: Page) {
    super(page);
    this.header = new Header(page);
    this.list = page.getByTestId('inventory-list');
    this.items = page.getByTestId('inventory-item');
    this.itemNames = page.getByTestId('inventory-item-name');
    this.itemPrices = page.getByTestId('inventory-item-price');
    this.itemImages = this.items.getByRole('img');
    this.sortSelect = page.getByTestId('product-sort-container');
  }

  /** A single product card, found by its visible name rather than by position. */
  item(name: string): Locator {
    return this.items.filter({ has: this.page.getByText(name, { exact: true }) });
  }

  async expectLoaded(options?: { timeout?: number }): Promise<void> {
    await this.expectOnPage(options);
    await expect(this.list).toBeVisible(options);
  }

  async sortBy(option: SortOption, options?: { timeout?: number }): Promise<void> {
    await this.sortSelect.selectOption({ label: sortOptions[option] }, options);
  }

  async addToCart(name: string): Promise<void> {
    await this.item(name).getByRole('button', { name: 'Add to cart' }).click();
  }

  async removeFromCart(name: string): Promise<void> {
    await this.item(name).getByRole('button', { name: 'Remove' }).click();
  }

  async openProduct(name: string): Promise<void> {
    await this.item(name).getByTestId('inventory-item-name').click();
  }

  /** Snapshot of the rendered prices; only call after expectLoaded(). */
  async prices(): Promise<number[]> {
    const texts = await this.itemPrices.allTextContents();
    return texts.map((t) => Number(t.replace('$', '')));
  }
}
