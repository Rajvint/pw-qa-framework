import { test as base } from '@playwright/test';
import { TodoPage } from '../pages/todomvc/TodoPage';

/** TodoMVC is anonymous: no roles, every test gets a fresh context (empty localStorage). */
export const test = base.extend<{ todoPage: TodoPage }>({
  todoPage: async ({ page }, use) => {
    const todoPage = new TodoPage(page);
    await todoPage.goto();
    await use(todoPage);
  },
});

export { expect } from '@playwright/test';
