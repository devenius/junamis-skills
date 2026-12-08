# Sources

All sources were opened and checked on 2026-12-08. Versions are what the page showed at that time; tool flags and defaults change, so confirm against the installed version before quoting a command.

| Source | Version / date | Covers | URL |
|---|---|---|---|
| Effective Troubleshooting (Google SRE Book, ch. 12) | Book published 2017; page opened 2026-12-08 | Triage, examine, diagnose, test and treat; hypothesis discipline; pitfalls | https://sre.google/sre-book/effective-troubleshooting/ |
| Postmortem Culture: Learning from Failure (Google SRE Book, ch. 15) | Book published 2017; page opened 2026-12-08 | Postmortem triggers, blameless culture, review and sharing | https://sre.google/sre-book/postmortem-culture/ |
| git-bisect(1) | Git manual, last updated in 2.56.0 (2.56.1 unchanged) | Bisect workflow, `run`, `skip`, `reset`, alternate terms | https://git-scm.com/docs/git-bisect |
| GDB User Manual | GNU GDB current documentation; index last modified 2023-12-22 | Breakpoints, stack inspection, attach, core dumps | https://sourceware.org/gdb/current/onlinedocs/gdb.html/ |
| pdb — The Python Debugger | Python 3.15.2 documentation | Breakpoints, stepping, post-mortem, attach by PID (3.14+) | https://docs.python.org/3/library/pdb.html |
| strace(1) | Linux man-pages, page opened 2026-12-08 | Syscall/signal tracing, `-p`, `-f`, `-e trace=`, `-T`, `-r`, `-k`, `-c` | https://man7.org/linux/man-pages/man1/strace.1.html |
| Diagnostics (Go) | Go documentation, page opened 2026-12-08 | pprof profiles, execution tracer, Delve/GDB, runtime stats | https://go.dev/doc/diagnostics |
| Debugging Node.js | Node.js Learn, page opened 2026-12-08 | `--inspect`, `--inspect-brk`, inspector security, remote debugging | https://nodejs.org/learn/getting-started/debugging |

## Version caveats

- Git: the manual is versioned; `git bisect run` and `--first-parent` are long-standing, but check `git --version` before relying on newer options.
- Python: `python -m pdb -p <pid>` requires Python 3.14 or newer. On older versions, use `py-spy` or a signal-based dump instead.
- Node.js: the inspector is available from Node.js 8 onward; the legacy `--debug` protocol is gone. Confirm the runtime version.
- GDB: commands differ slightly across architectures and between GDB and LLDB. Confirm with `help` in the session.
- Go: GDB support is limited by goroutine and runtime behavior; Delve is recommended. Confirm the toolchain version.
- Google SRE material is operational guidance from one organization, not a specification. Adapt it to the project's incident policy.

## Not used as sources

Marketing pages, unsourced benchmark claims and AI-generated summaries were not treated as evidence. No external skill content was used or bundled for this document.
