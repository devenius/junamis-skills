# Version gates

## When to load this reference

Load this before recommending newer syntax or a core-class feature, when supporting more than one Ruby version, or when a project's minimum version is unclear.

## How to establish the gate

```bash
ruby -v
ruby -e 'p RUBY_VERSION'
ruby -e 'p RUBY_VERSION.split(".").map(&:to_i)'
# prefer capability detection when possible
ruby -e 'p "".respond_to?(:bytesplice)'
```

Read the project minimum from the gemspec (`required_ruby_version`), Gemfile (`ruby`), `.ruby-version` and CI matrix. The lowest declared version is the gate, not the newest machine.

## Known gates (verify on the installed version)

| Feature | Since | Notes |
|---|---|---|
| `Kernel#yield_self` / `Kernel#then` | 2.5 / 2.6 | `then` is the later alias |
| Pattern matching `case/in` | 2.7 | Experimental; refinements in later versions |
| Numbered block parameters `_1` | 2.7 | |
| Beginless range `..5` | 2.7 | |
| Endless method definition `def f = expr` | 3.0 | |
| Rightward assignment `expr => pattern` | 3.0 | |
| Find pattern `[*, x, *]` | 3.0 | |
| `Hash#except` | 3.0 | |
| Hash shorthand `{x:}` | 3.1 | |
| Anonymous block forwarding `def f(&) = g(&)` | 3.1 | |
| `Data.define` | 3.2 | Immutable value objects |
| Anonymous rest forwarding `*` / `**` | 3.2 | Confirm the exact form on your version |
| `it` block parameter | 3.4 | Single implicit parameter |
| Prism as default parser | 3.4 | `--parser=parse.y` still available |
| Frozen-string mutation deprecation | 3.4 | Warns without the magic comment |
| `Array#rfind`, `Array#find` override | 4.0 | See 4.0 release notes |
| `Set` and `Pathname` as core classes | 4.0 | Previously stdlib/autoloaded |
| Toplevel `Ruby` module | 4.0 | Reserved in 3.4 |
| `Ractor::Port` | 4.0 | Replaces `Ractor.yield`/`Ractor#take` |
| `*nil` no longer calls `nil.to_a` | 4.0 | Language change |
| Leading `&&`/`||` continues the previous line | 4.0 | Like fluent dot |

This table is orientation, not a specification. Confirm with the official release notes or `ruby -e` on the target version before shipping gated code.

## Strategies for multi-version support

- **Capability detection** over version checks: `respond_to?`, `defined?(Constant)`, feature probes.
- **Polyfill in one place**: a compatibility shim with a test that runs on the oldest version.
- **Conditional syntax**: syntax that does not parse on an older parser cannot be hidden behind `if`. Avoid gated *syntax* in files that older Rubies must parse; use alternative constructs or separate files.
- **CI matrix**: test the minimum and the current version, not only the newest.
- **Gem metadata**: set `required_ruby_version` honestly; Bundler will then refuse incompatible installs.

## Parser differences

Ruby 3.4 made Prism the default parser. In rare cases error messages or edge-case parsing differ from `parse.y`; `--parser=parse.y` exists for comparison. Do not assume a file parses identically on all engines or parser versions without running it.

## Reporting

State the exact version you checked against, the command used, and whether older supported versions were tested or only reasoned about. Never claim a feature "works everywhere" from a single run.
