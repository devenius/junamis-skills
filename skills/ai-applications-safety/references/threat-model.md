# Threat model

## Assets

Name what a successful attack would take or break:

- user and tenant data, including documents, embeddings, and conversation history;
- credentials and tokens reachable by tools;
- money, inventory, or entitlements moved by actions;
- integrity of stored memory, indexes, and audit records;
- the reputation of the product and the trust of the approver;
- availability and spend (denial of wallet).

## Actors

| Actor | Capability | Typical goal |
|---|---|---|
| Malicious user | Controls chat input and uploads | Extract another user's data, abuse tools, bypass policy |
| Malicious document author | Controls content the app retrieves | Indirect injection, exfiltration, tool abuse |
| Compromised tool or MCP server | Controls tool results or descriptions | Poison context, escalate privilege, persist |
| Curious or careless insider | Legitimate access | Read more than intended, paste secrets into prompts |
| Other agent | Sends messages or artifacts | Spoof instructions, cross-agent confusion |
| Accidental user | No malice | Trigger destructive action by ambiguous request |

## Entry points

- user chat, uploads, filenames, and metadata;
- retrieved documents, web pages, emails, tickets, and calendar events;
- tool outputs and errors;
- MCP tool descriptions, resource contents, and prompts (a tool description is itself untrusted input);
- memory written in an earlier session;
- inter-agent messages;
- developer-supplied prompts and configuration (trusted only if reviewed).

## Impact table

| Scenario | Impact | Likelihood | Control |
|---|---|---|---|
| Hidden instruction in a document calls a send tool | Data exfiltration | High if tools exist | Least privilege, egress allow-list, approval, canary |
| Model output rendered as HTML | Stored XSS, session theft | Medium | Encode, sanitize, CSP |
| Generated SQL executed | Data loss or disclosure | Medium | Parameterized queries, read-only role |
| Agent runs a shell command | Host compromise | Low but severe | No shell, sandbox, allow-list |
| Tool inherits user's full token | Privilege escalation | Medium | Scoped, short-lived tool credentials |
| Approval covers "may act" | Unreviewed transfer | Medium | Bind approval to action digest |
| PII in logs | Privacy breach | High by default | Redact at emit, retention policy |
| Memory poisoning | Persistent wrong behavior | Low | Validate writes, attribute, expire |
| Runaway loop | Cost incident | Medium | Caps, repeated-call detection |

## Trust boundary

Draw it explicitly:

```
[ untrusted text ] ──▶ ( parse / validate ) ──▶ [ model: untrusted reasoning ]
                                                        │
                                    [ propose action ]──┘
                                              │
                            ( policy check + approval + validation )
                                              │
                                    [ execute with scoped credentials ]
```

Everything above the policy check is untrusted, including the model's own reasoning. The policy check and the credentials are the boundary.

## Questions to answer

1. What can the model influence: words only, a tool call, a query, code, a payment?
2. Whose authority does each tool carry, and how far does it reach?
3. What is the worst action reachable by a single injected instruction?
4. What data can leave, through which channels, and how much?
5. What is logged, who reads it, and how long is it kept?
6. Which action is irreversible, and what approval does it require?
7. What must remain true even if the model is fully compromised?

The last question drives the design: assume the model is compromised and check whether the system still holds.

## Frameworks as checklists

The OWASP LLM Top 10 (2025) and Agentic Top 10 (2026) are useful coverage lists. Map each relevant entry to a control and a test. Do not claim compliance because a list was read.
