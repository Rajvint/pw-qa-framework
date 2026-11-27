import { expect, test } from '../../../fixtures/todomvc';
import { regression, smoke } from '../../../utils/tags';

const groceries = ['Buy milk', 'Book dentist', 'Water plants'];

test.describe('TodoMVC', () => {
  test(
    'adds todos in order and counts them',
    { tag: [smoke, regression] },
    async ({ todoPage }) => {
      await todoPage.add(...groceries);

      await todoPage.expectTitles(groceries);
      await todoPage.expectItemsLeft(groceries.length);
      await expect(todoPage.newTodo).toBeEmpty();
    },
  );

  test(
    'completing a todo moves it between filters',
    { tag: [regression] },
    async ({ todoPage }) => {
      await todoPage.add(...groceries);
      await todoPage.toggle('Book dentist');

      await todoPage.expectItemsLeft(2);
      await expect(todoPage.item('Book dentist')).toHaveClass(/completed/);

      await todoPage.filter('Active');
      await todoPage.expectTitles(['Buy milk', 'Water plants']);

      await todoPage.filter('Completed');
      await todoPage.expectTitles(['Book dentist']);

      await todoPage.filter('All');
      await todoPage.expectTitles(groceries);
    },
  );

  test('renames a todo by double-clicking it', { tag: [regression] }, async ({ todoPage }) => {
    await todoPage.add(...groceries);

    await todoPage.rename('Buy milk', 'Buy oat milk');

    await todoPage.expectTitles(['Buy oat milk', 'Book dentist', 'Water plants']);
  });

  test(
    'clear completed removes only completed todos and survives a reload',
    { tag: [regression] },
    async ({ todoPage, page }) => {
      await todoPage.add(...groceries);
      await todoPage.toggle('Buy milk');
      await todoPage.toggle('Water plants');

      await todoPage.clearCompleted();
      await todoPage.expectTitles(['Book dentist']);
      await expect(todoPage.clearCompletedButton).toBeHidden();

      await page.reload();
      await todoPage.expectTitles(['Book dentist']);
      await todoPage.expectItemsLeft(1);
    },
  );
});
