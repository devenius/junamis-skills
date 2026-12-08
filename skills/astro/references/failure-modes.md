# Failure modes

Symptoms that cross island, rendering, content and adapter boundaries, with the evidence that distinguishes them. Load this when a symptom could have more than one cause.

| Symptom | Likely cause | Evidence to collect | Recovery |
|---|---|---|---|
| Interactive component does nothing | Missing `client:*`, component is not a framework component, or renderer integration absent | Inspect the built HTML for the component's script; check the directive and `integrations[]` | Add the weakest valid directive; install the framework renderer; keep the directive on a directly imported component |
| Hydration mismatch or duplicated UI | `client:only` on a component that also SSR'd, or non-deterministic server output (time, random, browser-only value) | Compare server HTML with the first client render; look for `Date.now()`, `Math.random()`, `window` at render time | Make the first render deterministic, guard browser-only code, or move the value into a prop |
| Island has no data | `client:only` cannot see server data; non-serializable prop dropped | Inspect props passed from the `.astro` parent | Fetch in the parent and pass serializable data, or use a server island |
| Page shows stale or wrong user | Route was prerendered or shared-cached despite per-user data | Check `output`, `prerender`, cache headers and `routeRules`; request as two users | Mark the route on demand, set a private policy, authorize at the data boundary, re-test as two users |
| `Astro.cookies` is empty or throws | Route is prerendered; cookies need on-demand rendering | Check `output` and the route's `prerender` export | Add an adapter and render on demand, or remove the cookie read from the static path |
| Response header ignored | Header set inside a component or layout | Find where `Astro.response.headers` is set | Move it to the page or endpoint frontmatter |
| Build fails after upgrade | Astro 7's Rust compiler rejects unclosed tags and invalid nesting that older compilers tolerated | Read the compiler error and the v7 upgrade guide | Add missing closing tags; fix invalid HTML nesting |
| Whitespace disappeared between inline elements | Astro 7 defaults `compressHTML` to `'jsx'` | Compare rendered output with the source | Insert `{" "}` or set `compressHTML: true` |
| Markdown plugins stopped working | Astro 7 uses Sätteri by default; `@astrojs/markdown-remark` is no longer installed | Check `markdown.processor` and installed packages | Install `@astrojs/markdown-remark` and set `unified()` |
| Collection entries missing | Schema mismatch, loader base/pattern wrong, or entries filtered out | Run the dev server content sync; read schema errors; list matched files | Fix the loader pattern or schema; sort and filter explicitly |
| `set:html` output shows markup or script runs unexpectedly | `set:html` is an XSS sink and does not escape | Trace the value to its source | Sanitize untrusted HTML or use `set:text` / normal expressions |
| Image optimization fails | Remote host not authorized, Sharp missing, or adapter has no image service | Check `image.domains` / `remotePatterns`, installed `sharp`, adapter docs | Authorize the source, install Sharp, or configure a passthrough/remote service |
| View transitions break scripts | Bundled module scripts execute once; state is not re-initialized after navigation | Observe behavior after client-side navigation | Listen for `astro:page-load` / `astro:after-swap`; use `transition:persist` deliberately |
| Works in dev, fails in preview | Adapter-specific runtime, missing env at runtime, or non-streamed caching | Reproduce with `astro build` and `astro preview`, then on the real target | Fix the env/driver/adapter assumption; disable streaming only if the host requires it |
| Dev server slow or crashing on content | Large collection or stale data store | Check collection size and `.astro` data store | Clear the data store, narrow the loader, or move to live collections when freshness matters more than speed |

## Reporting a blocked result

If the Astro major, output mode, adapter, or the failing route's runtime cannot be established, report `blocked` with:

- what was checked and what it showed,
- the missing evidence,
- the smallest decision or access needed to continue,
- what is safe to do now without that evidence.

Do not present a conditional guess as a verified fix.
