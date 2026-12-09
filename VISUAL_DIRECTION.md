# Visual Direction — Alumni Mendunia

Status: **Historical exploration record; Direction A was approved and later refined as Modern Institutional Workspace**  
Decision owner: product owner  
Implementation: completed; `DESIGN.md` is the current visual authority

## 1. Decision frame

The visual direction must support three realities found in the product:

1. school staff perform form- and record-heavy work;
2. Dinas users scan across schools, permissions, reports, and system evidence;
3. status changes have business consequences and must be explicit.

The directions below do not invent features or data. Any proposed attention count, alert, chart, or distribution may be rendered only when a target API supplies the underlying data and its definition is agreed.

### Shared constraints

- Retain Indonesian as the UI language.
- Preserve actual role permissions and placement-transition rules.
- Preserve the existing brand asset; do not redraw the logo during this phase.
- No decorative gradients, glass effects, blobs, arbitrary accent colors, or universal card wrappers.
- Do not make charts the default representation when a ranked list, table, or sentence answers the task more directly.
- Meet WCAG 2.2 AA and support 320 px through wide desktop layouts.
- Reuse the current React stack and primitives where they remain fit for purpose.

## 2. Direction A — Ledger Operasional

**Recommendation**

### Design philosophy

Treat the product as an operational ledger: current state, responsible entity, evidence, and next valid action are always close together. Visual weight follows task urgency and record structure rather than component type.

### Visual identity

Institutional, precise, calm, and distinctly administrative. The signature device is a **status rail** derived from the actual placement lifecycle. It can appear as a compact linear history in alumni details and as an aggregate pipeline only when the data supports aggregation. It is functional, not decorative.

### Typography direction

- Plus Jakarta Sans for page titles and short structural headings.
- Inter for dense data, forms, tables, and supporting content.
- Tabular numerals for metrics, dates, and counts.
- Three primary screen levels: 24–28 px page title, 16–18 px section title, 14–16 px body/control text.

This reuses the current type foundation and reduces migration risk.

### Color direction

- Deep navy anchors navigation and institutional identity.
- Dark teal is reserved for primary actions, selected states, and focused progress.
- Cool neutral surfaces carry most of the product.
- Green, amber, red, and blue are semantic states only.
- Charts use one default series color unless stable categories are explicitly mapped and labelled.

### Layout

- Persistent role-aware left rail on large screens; drawer below the desktop breakpoint.
- Wide working canvas with a clear page header, a toolbar band, and content regions separated mainly by spacing and rules.
- Elevated surfaces are reserved for dialogs, drawers, and genuinely urgent attention—not every section.
- Detail pages use a main record column plus a narrower status/action rail when space permits.

### Information density

Compact but not compressed. Table rows default to 48–52 px; important actions remain at least 44 px high. The density is appropriate for repeated administration while maintaining legibility.

### Navigation

The current role-based module model is retained, but labels and active states become quieter and more precise. Utility actions such as account and logout remain separate from product modules.

### Table design

- A single toolbar contains search, filters, active-filter count, reset, and authorized primary action.
- Column headers remain visible on long data sets when technically feasible.
- Status, school, and dates have stable column positions.
- Row actions use a labelled menu when more than two; the main safe action may remain visible.
- Mobile switches to record summaries with priority fields and explicit detail navigation.

### Dashboard composition

1. role-specific page context and period/filter;
2. an attention queue only for real, definable conditions;
3. compact metric strip for essential totals;
4. one status pipeline or ranked evidence region;
5. recent activity or records requiring review.

The dashboard does not repeat a grid of equal statistic cards.

### Interaction style

Direct, low-motion, and explicit. State changes use action labels that name the outcome. Dialogs summarize consequences and return focus. Motion is limited to 120–180 ms feedback and restrained panel transitions; reduced-motion removes nonessential animation.

### Strengths

- Best fit for repeated administration and data scanning.
- Strong reuse of current typography, palette, shell, and native semantics.
- Lowest migration risk of the three directions.
- Makes the placement lifecycle a product-specific visual structure.
- Supports both school-level operation and Dinas oversight.

### Weaknesses

- Less expressive than a brand-led direction.
- Can become visually austere without careful hierarchy and content writing.
- A useful attention queue depends on agreed definitions and available API data.

### Risks

- Over-compression could hurt older or infrequent users.
- A status rail could be mistaken for a permitted transition if history and actions are not visually separated.
- Teams may reintroduce cards during implementation unless container rules are documented and reviewed.

## 3. Direction B — Jaringan Pendidikan DKI

### Design philosophy

Express the product as a network connecting schools, preparation, alumni, placements, and destinations. Relationship is the primary organizing idea.

### Visual identity

Civic and connected, with fine lines, nodes, and labelled links derived from real relationships. The signature device is a **connection map** used selectively for school-to-placement or process relationships. It must not become a decorative world map.

### Typography direction

- Plus Jakarta Sans remains the structural face.
- Inter remains the data face.
- Headings may use slightly stronger weight and tighter tracking than Direction A.
- Labels and legends receive more emphasis because diagrams require precise interpretation.

### Color direction

- Navy and teal remain anchors.
- A muted civic blue may distinguish network selection or information states.
- One restrained warm accent may identify attention, never decoration.
- Node/category colors require a stable legend and accessible non-color cues.

### Layout

- Compact left navigation plus a horizontal module/context band.
- Dashboard and detail pages alternate between relationship panels and dense lists.
- Connected entities may use master-detail or linked panels: school → alumni → placement.

### Information density

Moderate. More room is needed for relationship diagrams and explanatory labels, so fewer records fit above the fold than in Direction A.

### Navigation

The module rail remains, but page context includes breadcrumbs or relationship trails. Users can move from a school to its alumni or from an alumni record to its placement without losing context.

### Table design

Tables retain strong entity columns and may include a narrow visual connector or relationship summary. Filters emphasize school, cohort, destination, and placement state.

### Dashboard composition

- key totals in a compact band;
- a real school/placement relationship overview when API data supports it;
- ranked lists for schools or destinations;
- a task list for missing or delayed states;
- no generic “map for visual interest”.

### Interaction style

Selection and drill-down are the main interactions. Hover or focus highlights related entities, while click opens a persistent detail panel. All relationships must remain understandable without hover.

### Strengths

- Strongest product-specific identity of the three.
- Helps Dinas users understand cross-school and destination relationships.
- Could make data lineage and navigation clearer.

### Weaknesses

- Less efficient for high-volume data entry.
- Requires reliable relationship data and careful explanatory content.
- More UI states and responsive transformations are needed.

### Risks

- Lines/nodes can become decorative or suggest causality that data does not prove.
- Categorical colors may conflict with status colors.
- Complex relationship panels are harder to make accessible and useful on mobile.
- Higher implementation and QA cost.

## 4. Direction C — Dossier Alumni

### Design philosophy

Treat each record as a verified administrative dossier. The interface prioritizes completeness, chronology, and evidence over aggregate visualization.

### Visual identity

Document-like, sober, and human. The signature device is a **record index and timeline**: labelled metadata, section dividers, and chronological placement history. It avoids faux paper textures or decorative stamps.

### Typography direction

- Plus Jakarta Sans or a tested humanist sans for titles.
- Inter for controls and dense metadata.
- A restrained serif could be explored only for large record titles, subject to brand and readability validation; it is not recommended for tables or controls.

### Color direction

- Deep indigo/navy for structure.
- Warm off-white record surfaces against a cool application canvas.
- Teal for actions.
- Semantic colors remain limited to status and feedback.

### Layout

- Narrower navigation or top module navigation.
- Master-detail index on desktop: record list at left, dossier at right.
- Full-page dossier on smaller screens.
- Dashboard becomes a review desk with recent/flagged dossiers and concise totals.

### Information density

Mixed: dense index, comfortable detail reading. It is optimized for examining one record rather than comparing many records.

### Navigation

Module-level navigation is compact. Within records, an anchored section index moves between identity, education, placement, history, and audit context.

### Table design

The default list is an index with fewer priority columns. Selecting a row opens a persistent detail view; bulk comparison uses a separate expanded table mode.

### Dashboard composition

- review queue;
- recently changed records;
- completeness and lifecycle summaries only where definitions exist;
- minimal aggregate charting.

### Interaction style

Selection, section navigation, and chronological review. Edits occur in bounded sections with clear save/cancel and unsaved-change feedback.

### Strengths

- Excellent for alumni detail comprehension and status history.
- Strong human and administrative character without visual gimmicks.
- Natural fit for partial saves and evidence-based audit trails.

### Weaknesses

- Weaker for large-scale comparison and rapid bulk scanning.
- Master-detail patterns can feel constrained on mid-size screens.
- More substantial change from the current shell and list patterns.

### Risks

- Could resemble a document-management system more than an operational platform.
- A serif accent could reduce consistency or feel overly formal if not tested.
- Highest relearning cost for existing users.

## 5. Comparative evaluation

The scores are design judgments based on repository evidence, not measured user outcomes. Scale: 1 (poor fit) to 5 (strong fit).

| Criterion | Weight | A. Ledger Operasional | B. Jaringan Pendidikan | C. Dossier Alumni |
| --- | ---: | ---: | ---: | ---: |
| Repeated-task efficiency | 30% | 5.0 | 3.8 | 3.5 |
| Data legibility and status clarity | 25% | 4.8 | 4.2 | 4.5 |
| Reuse / migration risk | 20% | 4.8 | 3.3 | 3.0 |
| Product specificity | 15% | 4.4 | 4.9 | 4.3 |
| Responsive and accessibility fit | 10% | 4.6 | 3.5 | 3.8 |
| **Weighted result** | **100%** | **4.79** | **3.93** | **3.77** |

## 6. Recommendation

Choose **Direction A — Ledger Operasional**.

It best addresses the demonstrated problems while preserving stable foundations. It can remove the generic card-dashboard appearance without forcing a new mental model, and it gives Alumni Mendunia a recognizable product motif through the actual placement lifecycle. It also leaves room to borrow two useful ideas from the other directions:

- from Direction B: relationship trails between school, alumni, and placement where they improve navigation;
- from Direction C: a clear section index and chronological history on alumni detail.

This is a recommendation, not approval. Build remains blocked until the product owner confirms a direction.

## 7. Example structures for the recommended direction

### Dashboard — Dinas

```text
┌ Navigation ┐  Dashboard                                  [Period/filter]
│            │  Context sentence: scope and last update
│ Dashboard  │  ─────────────────────────────────────────────────────────
│ Alumni     │  Requires attention (real rules only)   Compact totals
│ Students   │  [condition + count + destination]      [A] [B] [C] [D]
│ Schools    │  [condition + count + destination]
│ Reports    │  ─────────────────────────────────────────────────────────
│ Monitoring │  Placement status pipeline     Ranked evidence / activity
└────────────┘  [prepare]—[active]—[complete]  [structured rows, not cards]
```

If no approved attention rules or supporting API data exist, the first region becomes “latest relevant activity” rather than a fabricated alert queue.

### Alumni list

```text
Alumni                                             [Tambah alumni — petugas]
Search by name or identifier
[School] [Graduation year] [Country] [Status]  3 filters active  [Reset]
─────────────────────────────────────────────────────────────────────────
Name / identifier     School       Graduation     Placement      Updated
Record row            …            …              Status label   …    [⋯]
─────────────────────────────────────────────────────────────────────────
Result count / pagination
```

### Alumni detail

```text
← Alumni     Person name / identifier                      [Edit identity]
School · graduation year · current placement status
─────────────────────────────────────────────────────────────────────────
Identity & education                        Placement status rail
Structured field groups                     Preparation
                                             Active employment
Placement evidence                           Contract completed/cancelled
Country · company · sector · dates           [Next valid action]

History                                      Context/help
Chronological, actor-aware events            No invented policy text
```

## 8. Approval choices

The next phase may begin only after one of these decisions:

- approve Direction A as recommended;
- approve Direction B or C;
- request a specific hybrid with named elements to keep/change;
- request another iteration before approval.

