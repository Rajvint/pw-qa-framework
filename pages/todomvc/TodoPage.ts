import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from '../BasePage';

export type TodoFilter = 'All' | 'Active' | 'Completed';

export class TodoPage extends BasePage {
  // Relative to the baseURL (".../todomvc/"), so the same object works on any host.
  protected readonly path = './';
  readonly newTodo: Locator;
  readonly items: Locator;
  readonly titles: Locator;
  readonly counter: Locator;
  readonly clearCompletedButton: Locator;

  constructor(page: Page) {
    super(page);
    this.newTodo = page.getByPlaceholder('What needs to be done?');
    this.items = page.getByTestId('todo-item');
    this.titles = page.getByTestId('todo-title');
    this.counter = page.getByTestId('todo-count');
    this.clearCompletedButton = page.getByRole('button', { name: 'Clear completed' });
  }

  item(title: string): Locator {
    return this.items.filter({
      has: this.page.getByTestId('todo-title').getByText(title, { exact: true }),
    });
  }

  async add(...titles: string[]): Promise<void> {
    for (const title of titles) {
      await this.newTodo.fill(title);
      await this.newTodo.press('Enter');
    }
  }

  async toggle(title: string): Promise<void> {
    await this.item(title).getByRole('checkbox', { name: 'Toggle Todo' }).check();
  }

  async rename(title: string, newTitle: string): Promise<void> {
    await this.item(title).getByTestId('todo-title').dblclick();
    const editor = this.items.getByRole('textbox', { name: 'Edit' });
    await editor.fill(newTitle);
    await editor.press('Enter');
  }

  async filter(name: TodoFilter): Promise<void> {
    await this.page.getByRole('link', { name, exact: true }).click();
  }

  async clearCompleted(): Promise<void> {
    await this.clearCompletedButton.click();
  }

  async expectTitles(titles: readonly string[]): Promise<void> {
    await expect(this.titles).toHaveText([...titles]);
  }

  async expectItemsLeft(count: number): Promise<void> {
    await expect(this.counter).toHaveText(`${count} ${count === 1 ? 'item' : 'items'} left`);
  }
}
