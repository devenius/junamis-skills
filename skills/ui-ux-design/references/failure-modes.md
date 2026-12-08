# Failure modes in UI/UX design work

Load this when a design effort is stalled, incoherent, or producing pretty artifacts that do not solve the problem.

## Problem-framing failures

| Symptom | Likely cause | Recovery |
|---|---|---|
| The team argues about colors before agreeing on the user | No problem frame | Write the user/job/outcome/non-goal sentence and get it agreed. |
| "Design for everyone" | No segmentation | Name the primary job and the extremes to check. |
| Endless stakeholder debate | No decision rights | Identify who approves what, and against which criteria. |
| Solution in search of a problem | Mandated feature | Reframe around the job it is meant to serve and test the assumption. |

## Research failures

- **Persona theater:** invented demographics with no evidence. Replace with behavioral clusters grounded in interviews or data, or label them as hypotheses.
- **Survey bias:** asking what people want instead of observing what they do. Triangulate with behavior.
- **Sample of one:** the loudest stakeholder as user. Separate opinion from evidence.
- **Stale research:** the product or audience changed. Date every insight.

## Information-architecture failures

- Organization-chart navigation instead of user mental models.
- Too many top-level items, or content buried five levels deep.
- Inconsistent labels for the same concept.
- No search or cross-links in a large product.
- URLs and back behavior that lose the user's place.

## Flow and state failures

- Only the happy path is designed; empty, error and partial states are missing.
- No cancellation or undo for long or destructive actions.
- Errors blame the user or leak stack traces.
- User input lost on validation, timeout or navigation.
- Loading states that shift layout or block the whole page.
- Optimistic updates that lie when the request fails.

## Visual and content failures

- Hierarchy built from many competing emphases rather than one primary.
- Contrast that fails the accessibility target.
- Decorative motion that distracts or harms vestibular-sensitive users.
- Lorem ipsum shipped to review; real lengths break the layout.
- Inconsistent iconography or terminology.

## Process failures

- **Fidelity mismatch:** high-fidelity comps used to debate structure.
- **Design system bypass:** one-off components that later cannot be maintained.
- **Review as taste:** feedback without a heuristic, user impact or evidence.
- **Handoff gap:** states, edge cases and interaction notes omitted.

## Reporting blocked or unverified work

State:

- what was attempted and what artifact exists;
- what evidence was gathered and what was not;
- the exact blocker (missing research, unavailable environment, unresolved decision);
- the safest next step and who must decide.

Never present an unverified assumption as a finding, and never claim a usability or accessibility result that was not actually tested.
