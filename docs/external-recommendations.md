# External recommendations

This catalog lists optional upstream skills and guidance that may help a task. Each entry records `repository_group`, `license_scope`, `per_skill_license_checked`, `last_verified`, `review_after` and `overlap_with_first_party` in addition to its selectors and evidence. Recommendations are advisory, disabled by default, and never bundled. A recommendation is not an install instruction and is not a permission grant. Verify the upstream license and selector before relying on a recommendation.

## Verification

Of the 24 recommendations across 15 repositories (13 GitHub owners), 24 entries were re-verified on 2026-12-10 at pinned HEAD commits (none rely on the earlier date). 17 record a named license and 7 remain unknown or unasserted; 4 record `per_skill_license_checked: true` because the skill folder itself contains a license file. Repository-level metadata is never treated as a per-skill license. Repository existence and selector location are verified; repository-level license metadata is recorded where GitHub reports it. A null license means no repository-level license was detected, not that the code is unlicensed. Check the skill folder's own license before use. Entries with an unknown license remain disabled and must not be presented as approved consumable skills.

## Re-verification

Recommendations are re-verified on a 90-day cadence (`review_after` is 90 days after `last_verified`). A repository-level license is never treated as applying to every contained skill. A moved selector or an archived repository disables the entry until rechecked. New candidates are added only after their exact selector, per-skill license, upstream revision and intended use are verified; repository existence alone is not sufficient.

| ID | Repository | Selectors | Applies to | License | Reviewed |
|---|---|---|---|---|---|
| `vercel-react` | https://github.com/vercel-labs/agent-skills | `react-best-practices` | `react`, `nextjs`, `frontend-performance` | unknown | 2026-12-10 |
| `vercel-design` | https://github.com/vercel-labs/agent-skills | `web-design-guidelines` | `frontend`, `ui-ux-design`, `frontend-accessibility` | unknown | 2026-12-10 |
| `vercel-native` | https://github.com/vercel-labs/agent-skills | `react-native-skills` | `react-native`, `expo`, `mobile-performance` | unknown | 2026-12-10 |
| `vercel-optimize` | https://github.com/vercel-labs/agent-skills | `vercel-optimize` | `vercel`, `nextjs-deployment` | unknown | 2026-12-10 |
| `anthropic-ui` | https://github.com/anthropics/skills | `frontend-design`, `theme-factory` | `frontend`, `ui-ux-design`, `ui-ux-design-design-system` | Apache-2.0 | 2026-12-10 |
| `anthropic-tests` | https://github.com/anthropics/skills | `webapp-testing` | `testing`, `playwright`, `frontend-testing` | Apache-2.0 | 2026-12-10 |
| `anthropic-docs` | https://github.com/anthropics/skills | `doc-coauthoring` | `technical-documentation` | unknown | 2026-12-10 |
| `anthropic-mcp` | https://github.com/anthropics/skills | `mcp-builder` | `ai-applications-mcp` | Apache-2.0 | 2026-12-10 |
| `anthropic-author` | https://github.com/anthropics/skills | `skill-creator` | `technical-documentation-skill-authoring` | Apache-2.0 | 2026-12-10 |
| `shadcn-official` | https://github.com/shadcn-ui/ui | `shadcn` | `shadcn-ui`, `frontend-components` | MIT | 2026-12-10 |
| `shadcn-community` | https://github.com/mattbx/shadcn-skills | `shadcn-component-discovery`, `shadcn-component-review` | `shadcn-ui` | MIT | 2026-12-10 |
| `nestjs-community` | https://github.com/Kadajett/agent-nestjs-skills | `nestjs-best-practices` | `nestjs` | unknown | 2026-12-10 |
| `supabase-postgres` | https://github.com/supabase/agent-skills | `supabase-postgres-best-practices` | `postgresql`, `database-performance`, `prisma`, `drizzle` | MIT | 2026-12-10 |
| `supabase-platform` | https://github.com/supabase/agent-skills | `supabase` | `supabase`, `authentication`, `nextjs-authentication` | MIT | 2026-12-10 |
| `expo-official` | https://github.com/expo/skills | `expo-overview`, `expo-router`, `expo-native-ui`, `expo-design-system`, `expo-data-fetching`, `expo-module`, `expo-upgrade`, `eas-app-stores` | `expo`, `react-native`, `mobile` | MIT | 2026-12-10 |
| `angular-official` | https://github.com/angular/skills | `angular-developer` | `angular` | unknown | 2026-12-10 |
| `cloudflare-official` | https://github.com/cloudflare/skills | `cloudflare` | `cloudflare`, `hono`, `object-storage` | Apache-2.0 | 2026-12-10 |
| `agent-browser` | https://github.com/vercel-labs/agent-browser | `agent-browser` | `testing-end-to-end`, `frontend-testing` | Apache-2.0 | 2026-12-10 |
| `pocock-tdd` | https://github.com/mattpocock/skills | `tdd` | `testing-unit`, `software-engineering-implementation` | MIT | 2026-12-10 |
| `pocock-requirements` | https://github.com/mattpocock/skills | `grill-me`, `grill-with-docs` | `project-discovery-requirements`, `software-architecture` | MIT | 2026-12-10 |
| `jsm-engineering` | https://github.com/jsmastery-pro/skills | `architect`, `scope`, `develop`, `debug`, `check`, `test`, `document` | `software-architecture`, `software-engineering`, `testing`, `technical-documentation` | MIT | 2026-12-10 |
| `driftlock` | https://github.com/KairosSignal/driftlock-agent-docs | `SKILL.md` | `technical-documentation-documentation-maintenance` | MIT | 2026-12-10 |
| `agent-rules` | https://github.com/lufox-digital/agent-rules-skill | `agent-rules` | `technical-documentation-skill-authoring` | MIT + CC-BY-SA-4.0 | 2026-12-10 |
| `find-skills` | https://github.com/vercel-labs/skills | `find-skills` | consumer discovery only | MIT | 2026-12-10 |

## Evidence notes

- **vercel-react** (verified-upstream): Checked 2026-12-10 at HEAD 5a37a6329fbad3666c3207392a6a7c0110e92efb: repository exists and is not archived; selector skills/react-best-practices/SKILL.md found. No LICENSE/COPYING/NOTICE in the selector directory or at the repository root; the README prose says MIT but GitHub metadata reports no license. Per-skill license not verified; treat as unknown.
- **vercel-design** (verified-upstream): Checked 2026-12-10 at HEAD 5a37a6329fbad3666c3207392a6a7c0110e92efb: repository exists and is not archived; selector skills/web-design-guidelines/SKILL.md found. No LICENSE/COPYING/NOTICE in the selector directory or at the repository root; README prose says MIT, GitHub metadata reports none. Per-skill license not verified.
- **vercel-native** (verified-upstream): Checked 2026-12-10 at HEAD 5a37a6329fbad3666c3207392a6a7c0110e92efb: repository exists and is not archived; selector skills/react-native-skills/SKILL.md found. No LICENSE/COPYING/NOTICE in the selector directory or at the repository root; README prose says MIT, GitHub metadata reports none. Per-skill license not verified.
- **vercel-optimize** (verified-upstream): Checked 2026-12-10 at HEAD 5a37a6329fbad3666c3207392a6a7c0110e92efb: repository exists and is not archived; selector skills/vercel-optimize/SKILL.md found. No LICENSE/COPYING/NOTICE in the selector directory or at the repository root; README prose says MIT, GitHub metadata reports none. Per-skill license not verified.
- **anthropic-ui** (verified-upstream): Checked 2026-12-10 at HEAD c82f95bc9d46711013adb11f692bcd915f559ce0: repository exists and is not archived; selectors frontend-design and theme-factory both have SKILL.md. Per-skill LICENSE.txt files found: skills/frontend-design/LICENSE.txt (Apache-2.0) and skills/theme-factory/LICENSE.txt (Apache-2.0, Copyright 2026 Anthropic, PBC). No repository-root license.
- **anthropic-tests** (verified-upstream): Checked 2026-12-10 at HEAD c82f95bc9d46711013adb11f692bcd915f559ce0: repository exists and is not archived; selector webapp-testing/SKILL.md found. Per-skill LICENSE.txt at skills/webapp-testing/LICENSE.txt (Apache-2.0, Copyright 2026 Anthropic, PBC). No repository-root license.
- **anthropic-docs** (verified-upstream): Checked 2026-12-10 at HEAD c82f95bc9d46711013adb11f692bcd915f559ce0: repository exists and is not archived; selector doc-coauthoring/SKILL.md found. No LICENSE/COPYING/NOTICE in the selector tree and no repository-root license; GitHub metadata reports none. Per-skill license unresolved; treat as unknown.
- **anthropic-mcp** (verified-upstream): Checked 2026-12-10 at HEAD c82f95bc9d46711013adb11f692bcd915f559ce0: repository exists and is not archived; selector mcp-builder/SKILL.md found. Per-skill LICENSE.txt at skills/mcp-builder/LICENSE.txt (Apache-2.0). No repository-root license.
- **anthropic-author** (verified-upstream): Checked 2026-12-10 at HEAD c82f95bc9d46711013adb11f692bcd915f559ce0: repository exists and is not archived; selector skill-creator/SKILL.md found. Per-skill LICENSE.txt at skills/skill-creator/LICENSE.txt (Apache-2.0). No repository-root license.
- **shadcn-official** (verified-upstream): Checked 2026-12-10 at HEAD c666d3cf934de461faf5ebfb24717cf06ab3bbd5: repository exists and is not archived; selector skills/shadcn/SKILL.md found. Repository root LICENSE.md is MIT (Copyright (c) 2023 shadcn); the selector subtree has no license file, so scope is repository, not per-skill.
- **shadcn-community** (verified-upstream): Checked 2026-12-10 at HEAD 4d6045fc5301b796353e90438a55e8293a55b04a: repository exists and is not archived; both selectors have SKILL.md. Repository root LICENSE is MIT; neither selector directory contains a license file, so scope is repository.
- **nestjs-community** (verified-upstream): Checked 2026-12-10 at HEAD 3986e0cede33958e000f959031cbee0cd83c2941: repository exists and is not archived; selector skills/nestjs-best-practices/SKILL.md found. No LICENSE/COPYING/NOTICE at the repository root or in the selector; GitHub metadata reports none. SKILL.md frontmatter declares MIT but no license file exists, so the status is unknown.
- **supabase-postgres** (verified-upstream): Checked 2026-12-10 at HEAD c9be0e931b7930f7d02126d04774d904c381e7d7: repository exists and is not archived; selector skills/supabase-postgres-best-practices/SKILL.md found. Repository root LICENSE is MIT (Copyright (c) 2026 Supabase); no license file in the selector directory.
- **supabase-platform** (verified-upstream): Checked 2026-12-10 at HEAD c9be0e931b7930f7d02126d04774d904c381e7d7: repository exists and is not archived; selector skills/supabase/SKILL.md found. Repository root LICENSE is MIT; no license file in the selector directory.
- **expo-official** (verified-upstream): Checked 2026-12-10 at HEAD d7589dd9875ad491421babcd1cc530a330cee9d4: repository exists and is not archived; all eight selectors have SKILL.md. Repository root LICENSE is MIT (650 Industries); plugins/expo/LICENSE is the same blob. No license file inside any selector directory, so scope is repository.
- **angular-official** (verified-upstream): Checked 2026-12-10 at HEAD cae1c61ac4b40ff239c0fbda072fb5af00c5ce0f: repository exists and is not archived; selector angular-developer/SKILL.md found. No LICENSE/COPYING/NOTICE anywhere in the repository and the README contains no license statement; GitHub metadata reports none. Status unknown.
- **cloudflare-official** (verified-upstream): Checked 2026-12-10 at HEAD a1a43d22585ad23bc4e51dc45dd70be030315939: repository exists and is not archived; selector skills/cloudflare/SKILL.md found. Repository root LICENSE is Apache-2.0; the selector directory has no license file.
- **agent-browser** (verified-upstream): Checked 2026-12-10 at HEAD fd77245d0d287c96cf6810a1ef0baa41d11cf9bb: repository exists and is not archived; selector skills/agent-browser/SKILL.md found. Repository root LICENSE is Apache-2.0 (Copyright 2025 Vercel Inc.); the selector directory has no license file, so the scope is repository, not per-skill.
- **pocock-tdd** (verified-upstream): Checked 2026-12-10 at HEAD 1fffdf0c54d934d4cde43044cdf7477ec5284dfd: repository exists and is not archived; selector skills/engineering/tdd/SKILL.md found. Repository root LICENSE is MIT; no license file in the selector directory.
- **pocock-requirements** (verified-upstream): Checked 2026-12-10 at HEAD 1fffdf0c54d934d4cde43044cdf7477ec5284dfd: repository exists and is not archived; selectors skills/productivity/grill-me/SKILL.md and skills/engineering/grill-with-docs/SKILL.md found. Repository root LICENSE is MIT; no license file in either selector directory.
- **jsm-engineering** (verified-upstream): Checked 2026-12-10 at HEAD 43b69e44c9ca905fe3a3418ccdf4102255e20d40: repository exists and is not archived; all seven selectors have SKILL.md. Repository root LICENSE is MIT; no license file inside any selector directory.
- **driftlock** (verified-upstream): Checked 2026-12-10 at HEAD c51bca5c0904e0b0f8bd38e86430f4c9214e3678: repository exists and is not archived; SKILL.md at the repository root. Root LICENSE is MIT; the skill directory is the repository root, so there is no separate skill-scoped license.
- **agent-rules** (verified-upstream): Checked 2026-12-10 at HEAD 308608065058dd9b7ff51bd5f18d787f648721e5: repository exists and is not archived; selector skills/agent-rules/SKILL.md found. Split licensing per the README: code (scripts, workflows, configs) is MIT (LICENSE-MIT) and content (skill definitions, docs, references) is CC-BY-SA-4.0 (LICENSE-CC-BY-SA-4.0). No license file inside the selector; GitHub reports NOASSERTION because of the split.
- **find-skills** (verified-upstream): Checked 2026-12-10 at HEAD 3ca7fc7f7fa409bd3039258f06d2f0747e0dc4c5: repository exists and is not archived; selector skills/find-skills/SKILL.md found. Repository root LICENSE is MIT (Copyright (c) 2026 Vercel, Inc.); no license file in the selector directory. ThirdPartyNoticeText.txt covers third-party components only.

## Consumption policy

- Do not automatically fetch, install, copy or execute an external skill.
- Do not treat a recommendation as reviewed for a project merely because it appears here.
- Prefer official framework/language documentation as the first-party fallback.
- If an external skill is used, the project owns the resulting configuration and risk.
- No external payload, lockfile, archive or credential belongs in this repository.
- `find-skills` is intentionally consumer-discovery-only and has no `applies_to` target; it is not a skill extension for any first-party ID.
