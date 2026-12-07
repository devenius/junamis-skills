# The copy-in model

## When to load this reference

Load when deciding what it means to “own” shadcn/ui components, where a local change should live, how to wrap or fork a component, how to record divergence, or how a future `shadcn add` should interact with local edits.

## What is actually copied

shadcn/ui is a distribution model, not a runtime component package. The CLI resolves a registry item and writes source files into the repository.

| Item content | Usually lands in | Owned by the project? |
|---|---|---|
| `registry:ui` component | `components/ui` or the configured `aliases.ui` | Yes |
| `registry:component` | `components` or a configured target | Yes |
| `registry:block` | Several files, often a page section | Yes |
| `registry:hook` | `hooks` | Yes |
| `registry:lib` | `lib` | Yes |
| `registry:page` / `registry:file` | A target path | Yes |
| `cssVars` / `css` | The Tailwind CSS entry | Yes, merged into the theme |
| npm dependencies | `package.json` and the lockfile | Yes |
| The `shadcn` package and `cn` | Dependencies used by the copied code and CSS | Yes |
| `components.json` | Project root | Yes |

Once written, the file is normal application source. It can be changed, reviewed, tested, type-checked and committed like any other file. There is no package upgrade that replaces it automatically.

## The ownership boundary

| Layer | Example | Upgrade cost | Prefer when |
|---|---|---|---|
| Semantic token | Remap `--primary` in `:root`/`.dark` | Low; one CSS edit | Brand or theme change affects many components |
| Call-site class/variant | `className="max-w-md"` or an existing variant | None to the copied file | One screen needs a layout or emphasis change |
| Wrapper component | `ConfirmDialog` composes `Dialog` | Low to medium; wrapper is yours | Product semantics, labels, analytics or permissions |
| Edit inside copied file | Add a `variant` to `button.tsx` | Medium; merge on every update | The change is genuinely part of the primitive and reused |
| Maintained fork | Rename the component and own its evolution | High; no upstream path | The design or behavior has diverged permanently |

Use the smallest layer that fully solves the need. A brand color never justifies editing twenty component files; a new primitive variant may.

## The `className` and slot boundary

Copied components usually merge a caller's `className` through `cn` and expose `data-slot` attributes. Preserve both conventions:

- `className` should be merged after the recipe, not before it.
- `data-slot` identifies the part for styling and testing; do not remove it to “clean up” markup.
- If the component uses CVA, keep the variant map and `VariantProps` intact when adding a value.
- If it uses a primitive's `asChild`/`render` API, forward the primitive's props and ref rather than reimplementing behavior.
- A wrapper should compose the primitive, not copy its internals. Add product labels and composition at the wrapper.

## Local divergence is a liability with a name

Every edit inside a copied file creates a merge obligation. Record it where the next maintainer will see it:

| Record | Content |
|---|---|
| Change note | Why the file differs, the date and the owner |
| Upstream baseline | Registry item, style, primitive base and version/tag |
| Tests | The behavior or visual state that depends on the divergence |
| Removal condition | When the change can be upstreamed, wrapped or dropped |

A comment in the file is better than tribal knowledge. An internal changelog or component inventory is better than a comment alone if the project has one. Do not rely on `git blame` as the only record.

## Updating a copied component

1. Read the resolved upstream item and its changelog before writing anything.
2. Run the read-only view/diff path (`shadcn view`, `shadcn add --diff`, `--dry-run`) for the installed CLI version.
3. Compare the upstream file with the local file; separate upstream changes from local divergence.
4. Decide: accept upstream, merge manually, keep local, or wrap instead.
5. Apply on a branch with the local change preserved; never let a bulk `--overwrite` decide.
6. Re-run type-check, behavior tests, visual snapshots and accessibility checks.
7. Update the divergence record and the pinned version/tag.

A three-way merge is ideal when the upstream and local histories are both available. Without it, treat the upstream file as a patch against the version you originally copied, not as a replacement for the current file.

## What not to do

- Do not copy a component into a private package and call it “shadcn” while hiding the source from the app that owns it.
- Do not edit the same concept in several copies; centralize it in a token, wrapper or one primitive.
- Do not remove `data-slot`, `className` merging or the variant helper to simplify a diff.
- Do not accept an upstream update that changes focus, portal, animation or keyboard behavior without verification.
- Do not treat the registry item's dependency list as complete; inspect the actual imports.
- Do not assume the file is current because `components.json` exists.

## Review checklist

- The copied files and their registry source are known.
- The smallest ownership layer was chosen and justified.
- Local divergence is recorded with an owner and removal condition.
- `className`, `data-slot` and primitive composition conventions are preserved.
- Dependencies and CSS variables added by the item were reviewed.
- An update path exists: view/diff, merge, test and pin.
- Accessibility behavior was verified after the change, not assumed from the primitive.

## Sources

- shadcn/ui documentation, Introduction, Components, CLI and registry. Accessed 2026-12-07. <https://ui.shadcn.com/docs>
- shadcn/ui registry item schema and file `target` behavior. Accessed 2026-12-07. <https://ui.shadcn.com/docs/registry/registry-item-json>
- shadcn/ui changelog, September 2026 `cn` package and registry import change; July 2026 Base UI default. Accessed 2026-12-07. <https://ui.shadcn.com/docs/changelog>
- Base UI and Radix UI composition documentation, `render`/`asChild` and primitive ownership. Accessed 2026-12-07. <https://base-ui.com/react/overview/quick-start>, <https://www.radix-ui.com/primitives/docs/overview/introduction>
