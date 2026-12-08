# Tax boundaries

Where tax is computed, what is stored, and what this skill does not decide.

## This is not tax advice

Tax law, registration thresholds, rates, exemptions and invoicing requirements are jurisdiction-specific and change. This skill only helps you place the boundary correctly in software and preserve evidence. The compliance or finance owner makes the determination.

## The boundary

| Layer | Owns | Does not own |
|---|---|---|
| Product | What is sold, where the customer is, what evidence exists | The rate |
| Tax engine or provider | Rate lookup, calculation, reverse charge, rounding | Your legal registration |
| Accounting | Posting the tax liability, filing | The engineering of the checkout |
| Compliance owner | Registration, nexus, exemptions, filings | The code |

## Evidence to collect

- Customer country from a reliable signal (billing address, tax ID, IP only as a weak hint).
- Whether the customer is a business (B2B) or consumer (B2C), and any VAT/GST ID with validation.
- Product tax category; digital goods, physical goods, services and SaaS often differ.
- Tax amount and rate applied, with the source and timestamp.
- Exemption certificate or reason, if exempt.
- Invoice currency and the currency of the tax authority.

Do not infer the customer's country from a card BIN alone, and do not silently default to your own country.

## Calculation order

Tax interacts with discounts and credits. Decide and document:

1. Is the discount applied before or after tax? Usually before, reducing the taxable base.
2. Is credit applied like a payment (after tax) or a discount (before)?
3. Is shipping or a service fee taxable?
4. Is the tax inclusive in the displayed price or added on top?
5. How is the total rounded, and do the lines sum to it?

Store the base, the rate, the tax and the total, so a later audit can reproduce each.

## Common mistakes

| Mistake | Consequence | Fix |
|---|---|---|
| Hard-coded rate | Wrong tax after a rate change | Maintained engine or rate table with dates. |
| Trusting the client's country | Wrong jurisdiction | Server-side address and validation. |
| No evidence stored | Cannot defend the filing | Persist address, ID, rate, source. |
| Mixing inclusive and exclusive | Totals are off | One convention per invoice, stored explicitly. |
| Refund without tax reversal | Overpaid tax | Credit note with tax lines. |
| Assuming a rate from memory | Invented number | Look it up; record the date. |
| Treating B2B and B2C the same | Wrong reverse-charge handling | Capture and validate business status. |

## Cross-border notes

- Digital services often tax where the customer is, not where you are.
- B2B cross-border may be reverse charge, shifting the obligation to the customer.
- Marketplaces and platforms may be deemed the supplier.
- Thresholds can mean you are not registered until a revenue or transaction count is reached.

These are examples of why the determination is legal, not a checklist to encode blindly.

## Implementation checklist

- The tax engine or provider is named and its version pinned.
- The customer location and business status are captured and validated server-side.
- Each invoice stores base, rate, tax, total and the rate source.
- Refund and credit note paths reverse tax consistently.
- Test and production use the same rules; test data never reaches a real filing.
- The compliance owner has reviewed which jurisdictions are enabled.
- Exemptions and reverse charge are recorded with evidence.
- Reports can reconstruct any filed period from stored invoices.
