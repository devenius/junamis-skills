# Locators: hierarchy, strictness and scoping

## Hierarchy

| Priority | Locator | Example | Strength |
|---|---|---|---|
| 1 | `getByRole` | `getByRole('button', { name: 'Checkout' })` | Encodes the accessibility contract |
| 2 | `getByLabel` | `getByLabel('Email')` | Form semantics |
| 3 | `getByPlaceholder` | `getByPlaceholder('Search orders')` | Only when no label exists |
| 4 | `getByText` | `getByText('Payment failed')` | Content, not controls |
| 5 | `getByTestId` | `getByTestId('line-total')` | Deliberate escape hatch |
| Never | `locator('div > span:nth-child(2)')` | — | Breaks on any refactor |

Also available: `getByAltText` for images, `getByTitle` for a title attribute. Role names come from the ARIA model; a wrong role usually means the markup is wrong.

## Why role first

The accessible name is what a screen reader and a user see. A locator on it fails when the UI genuinely stops being operable, which is the failure you want. A CSS locator fails when a class changes, which is noise. It also keeps the test honest about accessibility.

## Strictness

Actions and assertions require exactly one match. When several match, Playwright raises a strict-mode violation instead of picking one. That is a feature: it forces a decision.

```ts
// Ambiguous: two "Save" buttons
await page.getByRole('button', { name: 'Save' }).click();

// Scoped to the dialog
await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click();

// Filtered by nearby text
await page.getByRole('listitem').filter({ hasText: 'Order 42' })
  .getByRole('button', { name: 'Save' }).click();
```

## Disambiguation tools

| Tool | Use |
|---|---|
| More specific name | Distinct accessible label |
| `filter({ hasText })` | Container with known content |
| `filter({ has: locator })` | Container that contains a child |
| `filter({ hasNot / hasNotText })` | Exclude a known variant |
| Chaining | `row.getByRole('cell').nth(2)` |
| `nth`, `first`, `last` | Only when order is a real contract |
| `within(parent)` | Combine two existing locators (newer versions) |
| `and` / `or` | Intersect or union locators (confirm version support) |

`first()` on an ambiguous locator is a temporary sedative, not a fix.

## Scoping to the smallest container

Locate the row, card, dialog or section first, then the control inside it. This avoids page-wide text matches and makes the test read like the user's task.

```ts
const cart = page.getByRole('region', { name: 'Cart' });
await cart.getByRole('button', { name: 'Remove' }).first().click();
```

## Duplicate labels in repeated components

Forms often repeat "Delete", "Edit" and "Save". Options:

- scope by the containing row/card;
- assert on a distinguishing field first;
- give each item a unique accessible name in the product (better for users);
- use `data-testid` carrying the entity id when semantics genuinely cannot distinguish.

## Internationalization

Text-based locators break when translations change or when the app runs in another locale. Prefer roles and stable labels; if text is unavoidable, pin the locale in the test or use a translation-independent attribute. Do not hard-code English copy in a multi-locale suite.

## Debugging a locator

- `npx playwright codegen <url>` to explore (not to commit generated selectors).
- UI mode or the trace's locator tree to see what matched.
- `locator.highlight()` or the Inspector to confirm the target.
- Print `await locator.count()` when unsure.

A locator that matches zero elements and one that matches three are different bugs: missing vs ambiguous.
