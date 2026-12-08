# Framing the design problem and mapping states

Load this when a request is vague, when the user or job is unclear, or when a flow needs its states and edge cases enumerated before design.

## From request to problem frame

A request like "make checkout better" hides a problem. Interrogate it with five questions:

1. **Who** is affected, and are there several distinct groups with different needs?
2. **What job** are they trying to finish, in their words?
3. **Where** does this sit in the larger journey, and what happens immediately before and after?
4. **What observable outcome** would tell us it improved?
5. **What is out of scope**, and who agreed?

Write the frame as: "For [user] in [context], who needs [job], we will [change], so that [measurable outcome], without [non-goal]." A frame that cannot be falsified is not a frame.

## Assumptions ledger

Keep a small table while designing:

| Assumption | Confidence | How it will be tested | Owner |
|---|---|---|---|
| Users abandon at the address step | Medium | Analytics funnel + 5 usability sessions | Design |

Every assumption is either tested, explicitly accepted as a risk, or removed. Do not let an untested assumption silently become a persona trait.

## Information architecture

- List the content and actions a user needs, grouped by their mental model, not the org chart.
- Name the navigation structure: hierarchy, hubs, cross-links, search.
- Check findability: could a new user predict where a given thing lives?
- Check depth and breadth: a flat, wide menu overloads; a deep, narrow tree hides.
- Label in the user's language; internal jargon is a defect.
- Plan URLs, deep links, breadcrumbs and back behavior.

## Flows

For each primary flow, capture:

- entry points (navigation, deep link, notification, return visit);
- the happy path as a numbered sequence;
- decision and branch points;
- interruptions (timeout, auth challenge, network loss, external dependency);
- exits, cancellation and save-for-later;
- the recovery path after each failure.

A flow with no cancellation or recovery path is unfinished.

## State matrix

For each screen or component, fill every cell:

| State | Content shown | Primary action | Announcement | Notes |
|---|---|---|---|---|
| Empty | What explains the absence | First useful action | Polite | Distinguish "nothing yet" from "no results" |
| Loading | Skeleton or progress | Cancel if long | Busy | Preserve layout to avoid shift |
| Partial | What is available | Continue or retry | Polite | Say what is still pending |
| Error | What failed, what is safe | Retry / alternative | Assertive only if urgent | Never lose user input |
| Success | Confirmation | Next step | Polite | Do not steal focus |
| Disabled | Reason | None | On focus | Explain why, not just grey out |
| Offline | What is cached or queued | Retry when online | Polite | Be explicit about unsynced data |

## Content-first design

Design with real content, not lorem ipsum:

- use real labels, realistic record counts and the longest supported translation;
- write microcopy for empty, error and confirmation states;
- test with missing images and long names;
- prefer plain language and a consistent voice.

## Edge cases worth designing early

- first use versus returning use;
- zero, one, many, and too many items;
- very long and very short text;
- slow network and partial failure;
- permission denied and session expired;
- undo and destructive confirmation;
- locale, RTL, time zone and currency;
- assistive technology and keyboard-only paths.

## Fidelity ladder

| Fidelity | Settles | Stop when |
|---|---|---|
| Sketch / paper | Structure, flow, rough hierarchy | Layout idea is agreed |
| Wireframe | IA, states, content order | Flow and states are complete |
| High-fidelity | Visual language, spacing, tone | Structure is stable |
| Prototype | Interaction and transitions | Behavior is testable |

Do not jump a rung to satisfy a stakeholder who wants something pretty.
