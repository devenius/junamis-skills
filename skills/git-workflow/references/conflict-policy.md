# Conflict policy and resolution

## When to load this reference

Load when a merge, rebase, cherry-pick or revert conflicts; when the same files conflict repeatedly; when lockfiles, generated files, binaries or renames are involved; or when a resolution may have dropped one side's intent.

## Before resolving

1. **Name the operation.** Merge, rebase, cherry-pick and revert present conflicts differently and have different `--continue`/`--abort` paths.
2. **Record the base.** `git merge-base <ours> <theirs>` identifies the common ancestor. A two-way diff without the base hides why both sides changed.
3. **List the unmerged paths.** `git diff --name-only --diff-filter=U`, `git ls-files -u`.
4. **Read both sides and the base.** Use `git diff`, `git show :1:<path>`, `git show :2:<path>`, `git show :3:<path>` for base, ours and theirs.
5. **Decide the intent.** A conflict is a semantic decision. "Take ours" or "take theirs" without reading both is not a resolution.

## Ours and theirs are not stable labels

| Operation | Stage 2 "ours" | Stage 3 "theirs" |
|---|---|---|
| Merge | The branch you are on | The branch being merged |
| Rebase | The upstream/base being replayed onto | The commit being replayed |
| Cherry-pick | The target branch | The picked commit |
| Revert | The current branch | The parent side used to compute the inverse change |

During a rebase, "ours" is the base, so choosing "ours" often discards the change you are replaying. Read the operation before using a side-selection shortcut.

## Conflict style

`merge.conflictStyle` can be `merge`, `diff3` or `zdiff3`. `diff3` and `zdiff3` include the common ancestor, which usually makes the intent visible. Set it locally or per command, and tell the user if it changes their output. Resolve markers manually; never commit `<<<<<<<`, `=======` or `>>>>>>>`.

## Resolution policy

1. **Understand both changes.** Read the commit messages and diffs that introduced each side.
2. **Resolve by intent.** Combine both behaviors, or choose one with a recorded reason.
3. **Handle generated files correctly.** Regenerate lockfiles with the package manager instead of hand-merging them. Regenerate code from source. For binaries, choose one version deliberately and record the choice.
4. **Handle rename/delete conflicts explicitly.** Confirm the final path and whether the deleted side's content is still needed.
5. **Test before continuing.** Run focused tests first, then the required suite; a conflict-free file can still be semantically wrong.
6. **Record the decision.** Note non-obvious resolutions in the commit message or pull request.

For stage inspection (`git show :1:<path>`, `:2:`, `:3:`), staging, `--continue` and `--abort` mechanics, use `git-recovery`. This reference owns the policy and the file-type rules; recovery owns the operational walkthrough.

## Recurring conflicts

- `rerere.enabled` records resolutions and reuses them. Review what it applied; a stale recorded resolution can be wrong.
- `git rerere status` and `git rerere diff` show the recorded state. `git rerere forget <path>` discards a bad resolution.
- If the same files conflict every integration, fix the structural cause: split ownership, move generated files, reduce branch lifetime, or add a formatting/lockfile policy.
- Do not normalize line endings or reformat a whole file during conflict resolution; it obscures the actual change and creates future conflicts.

## File-type rules

| File type | Rule |
|---|---|
| Lockfile | Regenerate with the project's package manager; verify the resolved versions and that unrelated packages did not move. |
| Generated code | Regenerate from the generator and inputs; do not hand-edit. |
| Binary or asset | Choose one version; record why; verify the asset opens and is the intended revision. |
| Documentation | Merge both edits when they are independent; preserve links and anchors. |
| Configuration | Resolve by environment semantics, not by side; check for duplicate keys and precedence. |
| Submodule gitlink | Choose the intended submodule commit; confirm the submodule contains it. |

## Abort and recovery boundary

- `git merge --abort` attempts to reconstruct the pre-merge state; uncommitted changes present before the merge can make exact reconstruction impossible.
- `git rebase --abort` returns to the original branch tip. `git cherry-pick --abort` returns to the pre-sequence state.
- If the abort path fails or commits were lost, stop and use `git-recovery`. Do not layer another reset on top.

## Verification

```bash
git status --short --branch
git diff --name-only --diff-filter=U
git ls-files -u
git diff --check
git log --oneline --graph --decorate -n 20
```

Complete when no unmerged paths remain, no conflict markers are present, the resolved tree reflects both sides' intent, the affected tests pass, and the operation state is clean. Record any test that could not run.

## Anti-patterns

- Blindly taking one side to make the conflict disappear.
- Hand-editing a lockfile.
- Committing conflict markers or a partially resolved file.
- Resolving during a rebase as if it were a merge, without noticing the swapped sides.
- Running `git reset --hard` or deleting the branch mid-conflict.
- Treating a clean `git status` as proof that the semantic conflict is resolved.

## Sources

- Git, `git-merge(1)` — conflict presentation, `merge.conflictStyle`, `--abort` and `--continue`. https://git-scm.com/docs/git-merge — accessed 2026-12-08.
- Git, `git-rebase(1)` — conflict behavior, ours/theirs during replay, `--abort` and `--continue`. https://git-scm.com/docs/git-rebase — accessed 2026-12-08.
- Git, `git-cherry-pick(1)` — conflict and sequence handling. https://git-scm.com/docs/git-cherry-pick — accessed 2026-12-08.
- Git, `git-rerere(1)` — recording and reusing resolutions, and forgetting a bad one. https://git-scm.com/docs/git-rerere — accessed 2026-12-08.
- Git, `git-ls-files(1)` — stage 1/2/3 conflict entries. https://git-scm.com/docs/git-ls-files — accessed 2026-12-08.
