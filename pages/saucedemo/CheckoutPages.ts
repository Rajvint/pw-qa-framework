import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from '../BasePage';
import { Header } from './Header';
import type { CheckoutInfo } from '../../test-data/saucedemo';
import { parsePrice } from '../../utils/money';

/** Step one: "Your Information". */
export class CheckoutInfoPage extends BasePage {
  protected readonly path = '/checkout-step-one.html';
  readonly firstName: Locator;
  readonly lastName: Locator;
  readonly postalCode: Locator;
  readonly continueButton: Locator;
  readonly error: Locator;

  constructor(page: Page) {
    super(page);
    this.firstName = page.getByTestId('firstName');
    this.lastName = page.getByTestId('lastName');
    this.postalCode = page.getByTestId('postalCode');
    this.continueButton = page.getByRole('button', { name: 'Continue' });
    this.error = page.getByTestId('error');
  }

  /** Fields left undefined are left empty, which is how validation is exercised. */
  async fillForm(info: Partial<CheckoutInfo>): Promise<void> {
    if (info.firstName !== undefined) await this.firstName.fill(info.firstName);
    if (info.lastName !== undefined) await this.lastName.fill(info.lastName);
    if (info.postalCode !== undefined) await this.postalCode.fill(info.postalCode);
  }

  async submit(info: Partial<CheckoutInfo>): Promise<void> {
    await this.fillForm(info);
    await this.continueButton.click();
  }

  async expectError(message: string): Promise<void> {
    await expect(this.error).toContainText(message);
    await this.expectOnPage();
  }
}

/** Step two: "Overview" with the price breakdown. */
export class CheckoutOverviewPage extends BasePage {
  protected readonly path = '/checkout-step-two.html';
  readonly itemNames: Locator;
  readonly subtotal: Locator;
  readonly tax: Locator;
  readonly total: Locator;
  readonly finishButton: Locator;

  constructor(page: Page) {
    super(page);
    this.itemNames = page.getByTestId('inventory-item-name');
    this.subtotal = page.getByTestId('subtotal-label');
    this.tax = page.getByTestId('tax-label');
    this.total = page.getByTestId('total-label');
    this.finishButton = page.getByRole('button', { name: 'Finish' });
  }

  /** Waits for the summary to render, then returns the parsed amounts. */
  async amounts(): Promise<{ subtotal: number; tax: number; total: number }> {
    await expect(this.total).toBeVisible();
    const [subtotal, tax, total] = await Promise.all(
      [this.subtotal, this.tax, this.total].map(async (l) => parsePrice(await l.innerText())),
    );
    return { subtotal: subtotal!, tax: tax!, total: total! };
  }

  async finish(): Promise<void> {
    await this.finishButton.click();
  }
}

/** Final "Thank you" page. */
export class CheckoutCompletePage extends BasePage {
  protected readonly path = '/checkout-complete.html';
  readonly header: Header;
  readonly completeHeader: Locator;

  constructor(page: Page) {
    super(page);
    this.header = new Header(page);
    this.completeHeader = page.getByTestId('complete-header');
  }
}
