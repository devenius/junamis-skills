# Diagrams

## When to load this reference

Load when drawing or reviewing architecture diagrams, choosing a C4 level, or deciding whether a diagram is honest enough to put in a design review.

## 1. The C4 model

The C4 model (Simon Brown, c4model.com) describes software architecture with a small set of hierarchical abstractions and matching diagrams. It is notation- and tooling-independent.

**Abstractions:** people, software systems, containers, components and code. A software system is made of one or more containers (applications and data stores); each container contains components; components are implemented by code elements.

**Static structure diagrams:**

| Level | Shows | Audience | Recommended? |
|---|---|---|---|
| 1. System context | The system in scope as one box, its people and external systems | Everyone, technical and not | Yes, for every team |
| 2. Container | Applications, data stores, responsibilities, technology, communication | Technical people, architects, operations | Yes, for every team |
| 3. Component | Components inside one container | Developers and architects | When a question needs it |
| 4. Code | Classes and interfaces | Developers | Rarely; generate on demand |

**Supporting diagrams:** system landscape (all systems, not just one), dynamic (runtime collaboration for a use case), and deployment (the same containers mapped to infrastructure and environments).

Not every system needs all four levels. The context and container diagrams are sufficient for most teams; code diagrams go stale fastest and are usually generated rather than drawn.

## 2. Notation rules

A diagram is useful when it stands alone. Follow the C4 notation guidance:

- Give every diagram a title that names its type and scope ("Container diagram for Ordering System").
- Include a key or legend for shapes, colours, line styles and arrowheads.
- Explain acronyms, or avoid them.
- State the element type (Person, Software System, Container, Component) and a short responsibility for each element.
- Name the technology for every container and component.
- Make every line unidirectional, labelled with intent, and specific ("sends order events to", not "uses").
- Label inter-process relationships with protocol and technology.
- Keep one abstraction level per diagram; do not mix users, containers and classes.
- Keep names, colours and shorthand consistent across the set.

C4 is notation-independent: you can use simple boxes, UML, or a diagramming tool. Consistency and clarity matter more than the notation.

## 3. Drawing the context diagram

- One box for the system in scope, centred.
- The people (roles or personas) who use it.
- The external software systems it talks to, with direction.
- Trust boundaries and data classification, if relevant, as annotations.
- No internal technology detail. This is the diagram you show to non-technical stakeholders.

## 4. Drawing the container diagram

- Each application, data store, queue or file store as a container.
- Responsibility, technology and owner on each.
- Synchronous and asynchronous relationships, labelled with protocol.
- Who reads and writes each data store, and which is the single writer.
- External systems and people that reach the containers.
- Deployment concerns (replication, failover, environments) belong in a deployment diagram, not here.

## 5. Dynamic and deployment views

- **Dynamic:** number the interactions for one feature or story, to show ordering and where latency or failure accumulates. Use sparingly.
- **Deployment:** map containers to environments (nodes, clusters, regions), one diagram per environment. This is where failure domains and network zones become visible.

## 6. Review a diagram

- [ ] Can a reader tell what is in scope and what is external?
- [ ] Is the abstraction level consistent?
- [ ] Does every element have a type, a responsibility, and (for containers) a technology and owner?
- [ ] Is every arrow labelled, directional and specific?
- [ ] Are data stores shown with their writer and reader?
- [ ] Are trust boundaries, protocol and async versus sync visible?
- [ ] Is the legend complete, and are names consistent with other diagrams and the decision records?
- [ ] Would the diagram survive a "what happens when this link fails?" question, or is that answer somewhere linked?

## 7. Keeping diagrams honest

Diagrams drift. Mitigate by:

- generating container or deployment diagrams from infrastructure-as-code, service catalog or telemetry where possible;
- dating each diagram and naming its source;
- reviewing diagrams at the same time as the ADRs they describe;
- retiring a diagram when it no longer matches reality instead of editing it beyond recognition.
