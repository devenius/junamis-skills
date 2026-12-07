# Failure modes

## When to load this reference

Load when state is duplicated or drifting, a store has become an implicit architecture, hydration or persistence behaves differently in production, or a migration is half-finished. Use it to diagnose before changing a library.

## 1. Triage sequence

1. **Name the wrong behavior in one sentence.** "The filter resets on reload" is testable; "state is messy" is not.
2. **Find the owners.** Which module writes the value? Which reads it? Which one wins?
3. **Check the version and rendering mode.** A React 17 assumption or a client-only store under SSR changes the diagnosis.
4. **Reproduce with one feature.** Disable unrelated stores if necessary.
5. **Fix the owner, not the symptom.** A synchronization effect usually hides a duplicate.
6. **Add the regression test.** Reload, Back/Forward, rejection, two users or two tabs — whichever exposed the bug.
7. **Record what was not exercised.** Browser, assistive technology, production build and concurrency gaps belong in the report.

Useful discovery commands (adapt to the project):

```bash
rg -n "create\(|configureStore|createStore|atom\(|proxy\(|signal\(" src
rg -n "useQuery|useSWR|loader|searchParams|localStorage|sessionStorage" src
rg -n "persist|devtools|skipHydration|migrate" src
```

## 2. Failure table

| Failure | Likely cause | Recovery | Proof |
|---|---|---|---|
| Duplicated value | Two stores, or URL and store both own a filter | Choose one owner, derive or delete the other | Change, reload and navigate; copies cannot diverge |
| Store dumping ground | Server data, drafts and modal flags in one store | Reclassify, move server data to the cache, keep UI local | Ownership record and reduced store surface |
| Stale server data | Response copied into a client store | Read from the cache; invalidate the key after mutation | Mutation then refetch shows new data |
| Rerender storm | Broad selector or new object every call | Narrow the selector, use shallow comparison, split state | Profiler shows fewer commits; interaction stays responsive |
| Hydration mismatch | Client store starts from `localStorage` or defaults | Serialize server state; defer persisted rehydration | Server HTML equals first client render |
| Cross-request leak | Module-level store or cache on the server | Create stores per request; pass via context | Two concurrent users receive different data |
| Persisted crash | Unversioned or unvalidated payload | Version, validate, migrate or discard | Old, corrupt and future payloads all recover |
| Cross-tab overwrite | Last-write-wins without a policy | Add `storage`/`BroadcastChannel`, merge or reject | Two-tab test matches the documented policy |
| URL/state divergence | Store mirrors the URL | Make the URL the input, write through history | Back/Forward and shared link agree |
| Multiple libraries, one concern | A second store added for convenience | Freeze one, adapt consumers, delete the other | One cache answers the resource |
| Migration stuck | Old and new owners both writable | Make the old path read-only, add a deadline, delete it | New path passes reload/SSR tests |
| Devtools leak | Tokens or personal data in actions | Redact, deny-list or disable in production | Action log contains no sensitive value |
| Unnecessary store | One screen, one reader | Local state, derivation, URL or context | No global dependency introduced |

## 3. Duplication and drift

Symptom: the same value changes in one place and not another, often after a fast interaction.

- If a prop is copied into state, either derive it or make the component deliberately uncontrolled. A new identity should reset state with `key`, not an effect.
- If a filter exists in both URL and store, the URL owns it; the request is derived.
- If a server response is copied into a store, the cache owns it; keep only a named projection if the UI needs one.
- If a parent and child both own a selection, lift to the closest common owner or pass an ID.

Do not "fix" duplication by synchronizing more aggressively. Two writable copies are the defect.

## 4. Hydration and SSR

Symptom: "Text content does not match server-rendered HTML", a flash of logged-out UI, or one user's data in another response.

Check in this order:

1. Is the store created per request, or imported as a module singleton?
2. Does the client start from the serialized payload, or from defaults?
3. Does render read `localStorage`, `window`, time or randomness?
4. Does persisted state hydrate before the first render?
5. Is the serialized JSON escaped before embedding?
6. Does a query cache serialize only settled, needed queries?

A mismatch can be masked with a client-only wrapper, but the underlying state contract is still wrong if server and client disagree about the same value. Document intentional client-only regions.

## 5. Persistence and migration

Symptom: a deploy breaks returning users, a draft appears for the wrong account, or two tabs fight.

- Treat stored data as untrusted input. Parse, validate, then migrate.
- Never change a default and assume stored values will update; bump the version when the new default must win.
- Scope keys by identity and purge on sign-out.
- Keep the old key and old URL parameter for a deprecation window; test the old build against new data if rollback matters.
- A migration that deletes data needs a backup or an explicit product decision.

## 6. Performance

Measure before changing the architecture. A slow interaction may be a rendering issue, not a state-library issue.

- Check selector output stability first. A new array or object per call defeats equality checks.
- Check subscription width: a component that selects the whole store rerenders on every field.
- Check context value identity and provider placement.
- Check hydration cost separately from client updates.
- Do not add memoization globally; it hides ownership defects and adds stale dependencies.

## 7. Blocked and unverified work

Report a blocker when:

- the installed major cannot support the required API and an upgrade is out of scope;
- the backend contract does not define authority or invalidation;
- the product has not decided shareability, persistence or retention;
- the environment cannot run the SSR, browser or concurrency check.

State the missing decision, the exact command attempted and the smallest next step. Never claim a check passed when it was not run, and never present an unverified production behavior as safe.

## Sources

- React documentation, *You Might Not Need an Effect* and `hydrateRoot`, accessed 2026-12-07: https://react.dev/learn/you-might-not-need-an-effect
- Zustand documentation, *SSR and hydration*, *persist* and *Troubleshooting* (Zustand 5.1.0), accessed 2026-12-07: https://zustand.docs.pmnd.rs/
- TanStack Query v5 documentation, *Important Defaults* and *SSR*, accessed 2026-12-07: https://tanstack.com/query/latest/docs
- Redux Toolkit documentation, *Usage Guide* and *RTK Query*, accessed 2026-12-07: https://redux-toolkit.js.org/
- MDN, `storage` event and `BroadcastChannel`, accessed 2026-12-07: https://developer.mozilla.org/
- W3C, *WCAG 2.2*, Recommendation 12 December 2024: SC 4.1.3 Status Messages, accessed 2026-12-07.
