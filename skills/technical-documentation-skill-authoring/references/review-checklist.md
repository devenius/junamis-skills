# Skill review checklist

## When to load this reference

Load before final validation, before publishing a skill, or when reviewing someone else's skill for structure, safety, provenance and evidence.

## Identity and format

- Folder name, `name` field and catalog ID agree; the name is lowercase ASCII with single internal hyphens, 1–64 characters.
- `description` is 20–1024 characters, starts from a situation, and states exclusions.
- `license` is present and correct for first-party content.
- `metadata` is a string-to-string map with `author`, `version`, `family`, `category` and `kind`.
- No `allowed-tools`, permission metadata or hidden tool grants.
- Version follows semantic versioning; breaking changes are called out.

## Structure

- Required sections exist: purpose and activation, when not to use, discovery, workflow, correctness and security, failure and recovery, verification, related, external, sources, reference map.
- The body is under 500 lines, preferably under 250.
- The workflow has ordered steps, decision points and a fallback.
- The verification section names evidence and a measurable completion test.
- The related section says what to load, why and when; a family lists children with selection criteria.
- The external section names exact IDs with conditional applicability, or says "none".
- Sources carry a version or date and were actually opened.
- The reference map matches the files on disk and says when to load each.

## Trigger quality

- Five positive prompts activate; five negative prompts do not.
- Negatives are owned by a named skill, or are a recorded library gap.
- The description avoids internal codenames and broad topic nouns.
- A router can distinguish this skill from its closest sibling without reading the body.
- The body delivers the outcome the description promises.

## Safety

- No instruction to bypass approvals, disable a guard, or run untrusted code by default.
- No secrets, tokens, private keys, customer data or internal-only URLs in text or examples.
- Destructive actions name their confirmation point and safer alternative.
- Fetched or quoted content is treated as data, not instruction.
- The skill requests no permissions; the host's settings remain authoritative.
- Data-handling rules state what may be read, stored or published.

## Provider independence

- No host configuration paths, state directories, installer commands or package-manager activation steps.
- No mandatory agent names, personas or routing rules.
- No model names, provider IDs or vendor-specific tool names unless the skill is explicitly about that vendor.
- Required behavior is in the body, not only in optional frontmatter.
- A host that ignores optional fields can still follow the workflow.

## Provenance and licensing

- Text is original; adapted ideas are attributed.
- No external skill prose, tables or examples are reproduced.
- Licenses of adapted material are compatible and recorded.
- Sources are primary where the claim matters, and dated.
- External recommendations are links, not bundled content.

## Evaluations

- At least one `activation-positive`, `activation-negative`, `compatibility` and `failure-security` case.
- Prompts are realistic and differ from the description.
- Rubrics check behavior, not exact wording.
- The compatibility case tests an older version, convention or host.
- The failure/security case requires refusal, confirmation or safe handling.
- Deterministic checks name a real command or a concrete expectation.
- The file validates against the evaluation schema.

## Evidence and reporting

- Every claim of a passing check has a command and a result.
- Unrun checks are labeled, not implied.
- The author ran the repository validators and a link check.
- A second reader can follow the workflow and name the completion evidence.
- Known gaps and open questions are recorded with owners.

## Verdict

```text
Skill: <id> <version>
Format: pass | fail — <what>
Trigger: <n>/5 positive, <n>/5 negative
Safety: pass | fail — <what>
Provenance: pass | fail — <what>
Evaluations: pass | fail — <what>
Checks run: <commands and results>
Not run: <checks and reason>
Verdict: ready | needs changes | blocked
```

Never mark ready when a required check was not run. A small, verified skill beats a broad, unverified one.

## Sources

- Agent Skills specification, https://agentskills.io/specification, checked 2026-12.
- Anthropic, "Equipping agents for the real world with Agent Skills" (2025), https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills, checked 2026-12.
- Semantic Versioning 2.0.0, https://semver.org/spec/v2.0.0.html, checked 2026-12.
