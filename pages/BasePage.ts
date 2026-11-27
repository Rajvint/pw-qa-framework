import { expect, type Page } from '@playwright/test';

/**
 * Minimal shared behaviour for page objects. Deliberately small: page objects expose locators and
 * intent-level actions; tests own the scenario. Paths are relative to the project's baseURL.
 */
export abstract class BasePage {
  protected abstract readonly path: string;

  constructor(readonly page: Page) {}

  async goto(): Promise<void> {
    await this.page.goto(this.path);
  }

  async expectOnPage(options?: { timeout?: number }): Promise<void> {
    await expect(this.page).toHaveURL(this.urlPattern(), options);
  }

  protected urlPattern(): RegExp {
    const escaped = this.path.replace(/^\.\//, '/').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`${escaped}(\\?.*)?$`);
  }
}
