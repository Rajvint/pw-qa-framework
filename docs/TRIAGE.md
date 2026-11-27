# Flaky test triage: `add item and verify cart` / `checkout shows correct price`

Corrected spec: [`tests/triage/cart-checkout.spec.ts`](../tests/triage/cart-checkout.spec.ts)

## What I observed

I ran the PR's spec unchanged, on its own, against the live site before changing anything:

| Test                           | Result                                                                                                              |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| `add item and verify cart`     | passed (3 s of its runtime is the hard wait)                                                                        |
| `checkout shows correct price` | **failed every time**: `locator.textContent: Test timeout of 30000ms exceeded`, waiting for `.inventory_item_price` |

The second test can't pass as written. Playwright gives every test a new browser context, so
the second test starts logged out. `/cart.html` sends it back to the login page, and
`textContent()` waits for a price that never appears. "Passes locally most of the time" most
likely means the tests were run one at a time from the IDE, or the first test was the only one
that ran. Either way, the spec has a shared-state bug and timing bugs, and the timing bugs are
the kind that show up only on slower CI machines.

## Problems, ranked by impact

| #   | Problem                                                                                                     | Why it causes flakiness or a misleading result                                                                                                                                                                                                |
| --- | ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Test 2 depends on test 1's browser state** (session cookie and cart).                                     | Each test gets a fresh context, so test 2 is logged out with an empty cart. This is the main failure, and with `--workers`, retries or sharding it can't be fixed by changing test order.                                                     |
| 2   | **Module-level `let cartCount` shared between tests**, plus `mode: 'serial'`.                               | State in module scope is per worker process. After a failure Playwright starts a new worker, and on a CI retry `cartCount` is `undefined` in the new process. Serial mode hides the coupling until CI retries or sharding split the tests.    |
| 3   | **Test 2's final assertion checks test 1's variable** (`expect(cartCount).toBe(1)`).                        | It asserts nothing about the checkout page. If the `force` click did nothing, the test still passes. That's a false green, which is worse than a red.                                                                                         |
| 4   | **`count()` read straight after the click**, then `expect(number)`.                                         | `count()` takes one snapshot and doesn't retry. If the badge renders a moment after the click (slow CI runner, busy main thread), the count is 0 and the test fails at random. `await expect(badge).toHaveText('1')` retries until it's true. |
| 5   | **`waitForTimeout(3000)`** after login.                                                                     | Too long on a fast machine (wasted 3 s per run) and too short on a slow one. It also hides the real condition (inventory loaded). Waiting on that condition is both faster and more reliable.                                                 |
| 6   | **`click(..., { force: true })`** on Checkout.                                                              | Skips Playwright's actionability checks (visible, enabled, not covered), so the click can happen before the button is ready, or on a hidden or covered button, and fail silently. Combined with #3, nothing would notice.                     |
| 7   | **Position-based XPath** `//div[@class="inventory_list"]/div[1]//button`.                                   | Breaks when the default sort changes, a class is added (`@class=` is an exact string match), or the markup is restructured. It also clicks whatever button is there, so if the item is already in the cart it clicks _Remove_.                |
| 8   | **Hard-coded `$29.99`** that silently relies on #7 picking the Backpack.                                    | The price check is only right by coincidence. If the first item changes, the failure looks like a pricing bug when it's really a locator problem. `textContent()` on a locator matching several cart rows also throws a strict-mode error.    |
| 9   | **Hard-coded URL and credentials** in the spec.                                                             | You can't point it at another environment, and the password ends up in git.                                                                                                                                                                   |
| 10  | **Misleading test name**: "checkout shows correct price" checks the _cart_ page, and never checks checkout. | Reviewers and failure triage trust the name.                                                                                                                                                                                                  |
| 11  | `page.fill/click(selector)` style and `#id` / `.class` selectors.                                           | Less readable and less resilient than locators by role, label or test id. Minor.                                                                                                                                                              |

## PR review comments

> **blocker**: `checkout shows correct price` depends on the login and cart from the first
> test, but every Playwright test gets a brand-new browser context. When I ran this branch the
> second test failed every time: it lands on the login page, and `textContent()` times out
> waiting for a price. Could each test set up what it needs? We have a `role` fixture that
> gives you a logged-in page (logged in once per worker), so the test only has to add its item.

> **blocker**: `let cartCount` at module level shares state between tests. It looks fine in
> serial mode, but on CI a retry runs in a new worker process where `cartCount` is
> `undefined`, and with sharding the two tests can run on different machines. A good rule:
> tests talk to each other only through the app, never through variables.

> **blocker**: the last line of test 2 (`expect(cartCount).toBe(1)`) re-checks test 1's number,
> so this test can't fail even if checkout is broken. Could we assert on the page instead,
> e.g. that we reached the "Checkout: Your Information" step?

> **blocker**: `waitForTimeout(3000)` makes this flaky in both directions (slow CI still
> races, fast machines wait for nothing). Playwright already waits for actions; for "the page
> is ready", wait on a condition: `await expect(page).toHaveURL(/inventory/)`.
> We also have a lint rule (`playwright/no-wait-for-timeout`) that will flag this.

> **suggestion**: `.count()` returns immediately, so it can read 0 before the badge renders.
> Web-first assertions retry for you: `await expect(cartBadge).toHaveText('1')`. Same idea
> for the price: `await expect(price).toHaveText('$29.99')` instead of `textContent()` + `toBe`.

> **suggestion**: `force: true` turns off the checks that make clicks reliable. If the button
> isn't clickable, that's useful information. If something really covers it, it's worth
> finding out why rather than forcing it. Could we drop it and see if anything fails?

> **suggestion**: the XPath picks "the first button in the first card", which depends on sort
> order and markup. Picking the product by name reads better and survives layout changes:
> `inventoryPage.addToCart('Sauce Labs Backpack')`. Then the `$29.99` check is clearly about
> the Backpack, and both values can live in `test-data/saucedemo.ts`.

> **suggestion**: base URL and credentials come from config (`baseURL` + `.env`), so
> `page.goto('/cart.html')` works in every environment and the password stays out of git.

> **nit**: the second test's name says "checkout" but it checks the cart. Maybe "cart shows
> the added item's price and opens checkout"?

> **nit**: prefer `getByTestId('username')` / `getByRole('button', { name: 'Login' })` over
> `#user-name`. They match what users see and what the app exposes for testing.

> Overall: the scenario is exactly the right one to cover. These comments are about making it
> trustworthy on CI, not about what it tests. Happy to pair on the fixture setup if useful.

## The fix

[`tests/triage/cart-checkout.spec.ts`](../tests/triage/cart-checkout.spec.ts) keeps the
original intent as two **independent** tests:

1. `adding an item updates the cart badge`: logged in via the role fixture; adds the Backpack
   by name; `expectCartCount(1)` (a retrying `toHaveText('1')`).
2. `cart shows the added item with its price and opens checkout`: sets up its own cart, checks
   the cart row and price via web-first assertions, clicks Checkout normally, and checks that
   checkout opened and the cart still holds one item.

No `serial`, no shared variables, no hard waits, no `force`, no positional selectors, and no
hard-coded URLs or secrets. Both tests pass under `--repeat-each=5 --workers=4`
(see [RELIABILITY.md](RELIABILITY.md)).
