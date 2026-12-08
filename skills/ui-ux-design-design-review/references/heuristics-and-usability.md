# Heuristics and usability

Load this when running a heuristic evaluation or judging whether a usability problem is real.

## Heuristic evaluation

1. **Learn the job and the flow** before judging screens.
2. **Walk each flow and state** as a real user would, on the real device if possible.
3. **Apply each heuristic** with a concrete question, and record what you observed.
4. **Note findings** with location, evidence and impact, not just a verdict.
5. **Consolidate** duplicates and calibrate severity with a second reviewer.

## Nielsen's ten heuristics as questions

| Heuristic | Ask of this screen |
|---|---|
| Visibility of system status | Does the user know what is happening, especially during waits? |
| Match system and real world | Are words and order the user's, not internal jargon? |
| User control and freedom | Can the user undo, cancel and leave? |
| Consistency and standards | Does it behave like the rest of the product and the platform? |
| Error prevention | Can the error be prevented rather than handled? |
| Recognition over recall | Must the user remember something from another screen? |
| Flexibility and efficiency | Can experts go faster while novices succeed? |
| Aesthetic and minimalist design | Is everything on screen supporting the task? |
| Error recognition and recovery | Are errors plain, specific and actionable? |
| Help and documentation | Is help available in context when needed? |

## Other useful lenses

- **Mental model fit:** does the interface match how users think the system works?
- **Cognitive load:** how many things must be held in working memory at once?
- **Affordance:** does it look like what it does?
- **Feedback loop:** action → visible result → next step.
- **Error cost:** what happens if the user is wrong, and is it reversible?

## Is it a real problem?

A finding is real if at least one holds:

- it violates a documented criterion or convention;
- it causes an observed error, delay or confusion;
- a user in a test or report struggled with it;
- it blocks an input method or assistive technology.

Otherwise label it **opinion** and rank it accordingly.

## Severity inputs

Score frequency, impact and persistence, then map to a severity band. A rare but data-losing bug can outrank a frequent cosmetic one.

## Usability testing complement

Heuristics find many issues cheaply but miss real behavior and can be wrong. When stakes are high, run a small moderated test with realistic tasks and compare findings. Record which method produced each finding.

## Reporting

Keep positives. A review that lists only defects loses what should be preserved. Each finding: location, observation, affected users, criterion, impact, severity, recommendation.
