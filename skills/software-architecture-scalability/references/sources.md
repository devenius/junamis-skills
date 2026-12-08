# Sources

Checked 2026-12-08. Versions and editions are recorded where known; online pages change, so the access date is part of the citation. Verify edition-specific guidance against the target stack and provider documentation before relying on it.

| Source | Used for | Version / date | Link |
|---|---|---|---|
| Mark Richards and Neal Ford, *Fundamentals of Software Architecture* | Architecture characteristics, scalability as a quality attribute, trade-offs | O'Reilly, 2020 | Publisher catalogue (book) |
| Neal Ford, Mark Richards, Pramod Sadalage and Zhamak Dehghani, *Software Architecture: The Hard Parts* | Decomposition, coupling, data ownership, trade-off analysis | O'Reilly, 2021 | Publisher catalogue (book) |
| Martin Kleppmann, *Designing Data-Intensive Applications* | Replication, partitioning, consistency, reliability under scale | O'Reilly; companion site accessed 2026-12-08 | https://dataintensive.net/ |
| Mor Harchol-Balter, *Introduction to Probability for Computing*, queueing chapter | Little's law, utilization, queueing intuition | Cambridge University Press, 2024; accessed 2026-12-08 | https://www.cs.cmu.edu/~harchol/Probability/chapters/chpt27.pdf |
| J. D. C. Little, "A Proof for the Queuing Formula: L = λW" | Original statement of Little's law | *Operations Research* 9(3), 1961 | Journal (paper) |
| Brendan Gregg, *Systems Performance*, 2nd ed.; USE Method page | Resource-level bottleneck analysis (utilization, saturation, errors) | Addison-Wesley, 2020; USE page last updated 2017, accessed 2026-12-08 | https://www.brendangregg.com/usemethod.html |
| AWS Well-Architected Framework | Performance efficiency, reliability and cost optimization practices | Framework page last updated 2026-11-16; accessed 2026-12-08 | https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html |
| AWS Well-Architected, Performance Efficiency Pillar | Sizing, scaling, caching, monitoring | Pillar page accessed 2026-12-08 | https://docs.aws.amazon.com/wellarchitected/latest/framework/performance-efficiency.html |
| AWS Well-Architected, Reliability Pillar | Fault isolation, adapt to demand, failure management | Pillar page accessed 2026-12-08 | https://docs.aws.amazon.com/wellarchitected/latest/framework/reliability.html |
| AWS Well-Architected, Cost Optimization Pillar | Cost awareness, right-sizing, demand management | Pillar page accessed 2026-12-08 | https://docs.aws.amazon.com/wellarchitected/latest/framework/cost-optimization.html |
| Google SRE Book, chapters on SLOs, handling overload and cascading failures | Error budgets, overload protection, metastable failure | O'Reilly, 2017; accessed 2026-12-08 | https://sre.google/sre-book/table-of-contents/ |

## Caveats

- Queueing formulas are models. Real arrival and service distributions, dependencies and contention change the numbers; use them to find the bottleneck, then measure.
- Provider quotas, instance limits and autoscaler behaviour are version-dependent and were not asserted here as fixed values. Check the current provider documentation.
- Book editions were not re-verified line by line on 2026-12-08; treat chapter-level claims as edition-specific.
- No benchmark numbers in this skill are claimed as measurements. All arithmetic examples are labelled illustrative.
