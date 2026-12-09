## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.

## Standing goal (set by Rizz, 8 Dec 2026)
**Get Rizzova's FIRST real order. Keep this target in mind on every task.** Prefer actions that bring Australian shoppers to checkout (social posts, ads for approval, backlinks, indexing, fast-AU-delivery items, New Year page /gifts/new-year-new-you). Zero spend without Rizz's approval. As of 8 Dec 2026 there are no real orders yet; the 12-hourly store check reports new paid orders.

**Budget (9 Dec 2026): Rizz cannot spend any money until she has a job. ORGANIC ONLY: no ads, no paid tools, no paid subscriptions or credits. Propose only free tactics (organic posts, creator outreach on commission, backlinks, SEO, Search Console).**
