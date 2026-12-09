# Alumni Mendunia — Design Blueprint

Status: **Approved visual refinement implemented; production dashboard reference restored**  
Companion documents: `PRODUCT_CONTEXT.md`, `DESIGN_AUDIT.md`, `VISUAL_DIRECTION.md`, `DESIGN_SYSTEM.md`, `SCREEN_SPECIFICATIONS.md`

<!-- ryux-context:start -->
Product: Alumni Mendunia, an education administration and alumni-data platform for SMK DKI Jakarta.
Business goal: Improve the reliability and efficiency of alumni, placement, active-student, school, user, report, and monitoring work without changing established authorization or business rules.
Audience: Petugas sekolah, admin Dinas, and viewer Dinas.
Problem: Core functions exist, but repeated equal-card composition, missing list/report controls, inconsistent interaction semantics, and desktop-first data presentation weaken priority, efficiency, accessibility, and product identity.
Scope: Visual refinement, Build, Critique, and QA of the React + Vite target; the legacy Next.js source remains read-only.
Success metric: No numeric product baseline is available. Initial gates are permission/rule preservation, WCAG 2.2 AA, complete state coverage, responsive integrity, and successful task-based usability validation.
Why choose it: The product owner explicitly requested restoration of the original production dashboard’s modern visual quality on 2026-11-27 while preserving the current React functions and data contracts. Outcome improvement still requires usability validation.
UI direction: Approved — “Modern Institutional Workspace”.
Taste references: `design-reference/Screenshot (525).png` is the primary visual authority; `design-reference/Screenshot (524).png` records the pre-refinement React state. Screenshot data is visual reference content only and is never copied as product data.
Design intent: A role-aware, modern institutional workspace where real operational totals, distribution, evidence, responsibility, and the next valid action are easy to scan without decorative dashboard filler.
What people do: Maintain school-scoped alumni and student data; manage placement transitions; inspect cross-school records and reports; administer accounts; monitor audit and service evidence.
Data rule: Display only values returned by approved product APIs or explicitly entered by users. Do not fabricate metrics, alerts, policies, deadlines, or examples that appear real.
<!-- ryux-context:end -->

## 1. Atmosphere

Calm, institutional, exact, and operational. The product should feel maintained by a careful public-service product team, not assembled from a generic dashboard kit.

The interface is visually quiet until status or consequence requires emphasis. Navy establishes institutional continuity, teal identifies deliberate action, and semantic colors communicate state. Structure comes from alignment, spacing, typography, and rules before cards, shadows, or decoration.

## 2. Evidence and confidence

| Decision input | Classification | Confidence |
| --- | --- | --- |
| Three user roles and route permissions | Observed in code/docs | Strong |
| Placement status and transition constraints | Observed in code/docs | Strong |
| Partial identity-save behavior | Observed in implementation | Strong |
| Navy/teal, logo, Plus Jakarta Sans + Inter | Observed in target | Strong |
| Pre-refinement React dashboard is visually flat and dominated by a dark rail | Observed in `Screenshot (524).png` and source | Strong |
| Original production dashboard uses a white rail, six lifecycle cards, distribution, and ranked lists | Observed in `Screenshot (525).png` | Strong |
| Cross-school filtering is important | Inferred from roles and legacy capability | Moderate; validate frequency/scale |
| Six API-backed lifecycle totals are the approved first dashboard read | Explicit owner direction + API shape | Strong |
| Compact density is preferred | Design inference | Thin; provide/test density options |

## 3. Users and needs

### Petugas sekolah

Needs to add and correct records quickly, understand conditional requirements, progress placement through valid states, and recover from partial failure without duplication. Own-school scope must remain obvious.

### Admin Dinas

Needs cross-school search and filters, clear status evidence, reliable reports, account administration, and system/audit visibility. The interface must reduce raw technical vocabulary without hiding evidence.

### Viewer Dinas

Needs the same cross-school clarity for reading and reporting without mutation affordances or misleading disabled actions.

## 4. Jobs to be done

- When recording an alumnus, help me complete required identity and placement information and tell me precisely what was saved.
- When a placement changes state, show only valid transitions and make the consequence unmistakable.
- When reviewing many schools or records, let me narrow, compare, and return to context without rebuilding the query.
- When monitoring or reporting, identify scope, period, definitions, and evidence so I can trust the result.
- When access is restricted or a system action fails, explain the safe next step without exposing implementation detail.

## 5. Design principles

1. **Task clarity over decorative uniformity.** Different content types should not be forced into identical cards.
2. **Operational overview before detail.** Lead with the six real alumni lifecycle totals, then distribution, ranking, activity, and supporting student evidence.
3. **Recognition over recall.** Keep scope, status meaning, active filters, and allowed next actions visible.
4. **Dense but legible over spacious but slow.** Optimize administrative scanning without shrinking targets or text.
5. **Recovery over dead ends.** Preserve valid work and state what succeeded, failed, and remains.

## 6. Visual and motion language

```yaml
direction:
  status: approved_for_build
  name: Modern Institutional Workspace
  atmosphere: modern, calm, institutional, precise, data-focused
  palette:
    canvas: "#F5F7FA"
    surface: "#FFFFFF"
    border: "#E4EAF0"
    text: "#172B43"
    muted: "#66788A"
    navy: "#173653"
    accent_teal: "#00858D"
    action: "#007B82"
    success: "#16A078"
    warning: "#E7A13B"
    danger: "#DC5656"
    info: "#315F87"
  typography:
    heading: Plus Jakarta Sans
    body: Inter
    treatment: restrained hierarchy, tabular numerals for data
    numeric_hierarchy: 32px for primary alumni lifecycle totals; 24px for supporting student totals
  shape:
    controls: 10px
    panels: 12px only for meaningful boundaries
    overlays: 16px
    status: pill only
  depth:
    default: white surfaces with thin borders and one restrained surface shadow
    elevation: stronger only for menus, drawers, dialogs, and popovers
  spacing:
    base: 4px
    rhythm: [4, 8, 12, 16, 24, 32, 40, 48]
  layout:
    large: persistent white role-aware rail and wide work canvas
    detail: main record plus status/action rail
    mobile: modal navigation and priority record summaries
  motion:
    level: L1 functional
    duration: 120-180ms
    reduced_motion: no nonessential translation or scale
  signature:
    institutional_shell: large official mark, white navigation rail, navy selected state, and teal actions
  avoid:
    - equal card grids for unrelated information; the six related lifecycle totals are an explicit exception
    - gradients and glass effects
    - decorative icon circles without a status or recognition role
    - decorative maps or network lines
    - raw enums and IDs
    - charts without task, definition, scope, and accessible alternative
```

### Decision receipt — visual refinement

Decision: restore the original production dashboard’s modern institutional language in the React application while retaining the current product flows and state model.  
Options: retain the flat dark-rail build / copy the production screenshot literally / restore its design language and adapt it to current functions.  
Evidence: 2 supplied screenshots, the current React source, and the `/api/dashboard` response contract.  
Confidence: High.  
Why: the third option restores the intended identity without copying reference data or removing current functions.  
Trade-off: more bounded surfaces and a slightly longer mobile dashboard.  
Assumption: the production screenshot remains the approved visual authority for this refinement.  
Dissent: none stated by the product owner.

## 7. Interaction model

### Navigation

- Persistent and role-aware on desktop.
- True modal drawer on smaller widths.
- Route changes preserve relevant list context.
- Module navigation and account utilities are visually separated.

### Search and filters

- Search uses a clear scope and is submitted or predictably debounced.
- Filters are grouped in one toolbar, expose active count, and can be reset.
- URL state is preferred for shareable, recoverable list context when safe.
- First-use empty and no-results are never the same message.

### Forms

- Labels, descriptions, requirements, and errors are programmatically associated.
- Conditional fields reveal why they appear and what a change will clear.
- Submit validates, focuses the first error, and prevents duplicate requests.
- Partial success explicitly identifies stored versus incomplete data.

### Status changes

- Display current state and history before mutation.
- Show only allowed next transitions.
- Confirmation title/action names the exact outcome.
- Server confirmation precedes visual completion.
- Cancellation and destructive access changes receive danger treatment.

### Feedback

- Inline feedback for local form/section errors.
- Toast only for nonblocking confirmation.
- Persistent alert for partial failure or system-wide issue.
- Focus moves to new error/confirmation content when needed and returns from modal surfaces.

## 8. Core component contracts

| Component | Contract |
| --- | --- |
| App shell | Skip link, role-aware modules, explicit scope, accessible mobile drawer |
| Page header | Title/context plus no more than one primary action |
| Toolbar | Search, supported filters, active count, reset, result context |
| Data table | Semantic headers, announced sorting, stable status/action placement |
| Mobile record list | Only decision-critical fields; clear detail action |
| Form field | Real label, help/error association, invalid state, focus behavior |
| Status badge | Mapped Indonesian label plus semantic color/non-color cue |
| Status rail | Real history and valid next step; cancellation is a branch |
| Dialog | Focus entry/trap/return, exact consequence, safe cancel, named final action |
| Tabs | Full keyboard and ARIA relationship contract |
| Request state | Distinct loading, first-use empty, no-results, error, permission, session states |

Full tokens and patterns are specified in `DESIGN_SYSTEM.md`.

## 9. Screen architecture

### Authentication

Desktop uses the approved split composition with a stacked typographic statement, “ALUMNI / SMK / MENDUNIA”, the supporting line “Pendataan alumni SMK yang bekerja di luar negeri.”, and the institutional footer; it does not render an image logo. The School / Dinas selector uses a cool blue-grey track with a white selected segment and dark selected label. Mobile hides the contextual hero and keeps the same focused login form. School and Dinas flows remain distinct. Activation, recovery, and password update are focused single-column tasks.

### Dashboard

The approved legacy production composition is the visual authority: a compact action row → six API-backed alumni lifecycle totals → country distribution → a two-panel evidence row → full-width recent activity. For petugas sekolah, the evidence row pairs graduation cohorts with active-student evidence; Dinas roles pair cohorts with top-school evidence. The visible dashboard title is omitted as in the approved reference, while a semantic `h1` remains for navigation and assistive technology. Cards are used only because the six totals are comparable peers; ranking, summary, distribution, and activity keep their own list/panel structures.

The legacy dashboard filter cannot be copied as a fake control because `/api/dashboard` does not accept its filter contract. Until that API capability is approved, the visible Filter disclosure explains the available path to detailed alumni data and never claims that aggregate totals were filtered.

On alumni detail, the empty current-placement state keeps the real initial-placement form. At 768 px and wider it uses the same three-column rhythm as the populated placement facts—country, initial status, placement confirmation—then a full-width action divider. No placement fact is fabricated to imitate a populated screenshot.

### Data management

Alumni and active-student lists share a toolbar/table/record-list grammar. Forms group related questions and make conditional clearing explicit. Detail pages use structured facts plus a lifecycle/action rail.

### Administration

School and user management translate system statuses into Indonesian and make access consequences explicit. Technical identifiers are secondary evidence, not primary labels.

### Reports and monitoring

Every output states scope, period, and definition. Reporting uses only decision-useful breakdowns. Monitoring uses accessible tabs and human-readable audit master-detail; zero is represented truthfully.

Full route-by-route behavior is specified in `SCREEN_SPECIFICATIONS.md`.

## 10. Content voice

### Voice

Formal, concise, respectful, and matter-of-fact. The interface helps users complete an administrative task; it does not celebrate routine actions or use promotional language inside the workspace.

### Rules

- Prefer action + object: “Simpan alumni”, “Terapkan filter”, “Batalkan keberangkatan”.
- Use “Anda” when a subject is necessary.
- State exactly what was preserved after failure.
- Translate enum values and format dates for Indonesian users.
- Avoid “Oops”, “Berhasil!” as a celebratory headline, unexplained technical terms, and generic “Ya, konfirmasi”.
- Do not create support contacts, service promises, deadlines, or policy explanations that are absent from approved sources.

## 11. Accessibility and responsive contract

- Target WCAG 2.2 AA.
- Keyboard-only operation for all core tasks.
- Visible `focus-visible` independent of hover.
- Minimum 44 px interactive target where practical; no dense icon cluster without adequate targets.
- Text reflows at 320 px and at 200% zoom without loss of function.
- Mobile tables become prioritized record summaries unless comparison requires contained horizontal scrolling.
- Charts have labels and a text/table equivalent.
- Motion respects `prefers-reduced-motion`.
- Dialog, drawer, menu, and tabs follow complete focus/keyboard patterns.

## 12. Business rules

### Decided from source

- Roles and routes follow the current authorization matrix.
- Petugas mutations are scoped to their school.
- Dinas roles are read-only for alumni/active-student records in the current UI.
- Placement transitions and date requirements remain guarded.
- Alumni identity can survive a failed placement save.
- `BELUM` training/placement clears destination and plan date; `SUDAH` requires them.
- KJP and provider are required on active-student creation.
- No automatic student-to-alumni conversion exists.

### Not decided

- Role-specific dashboard attention definitions.
- Numeric success targets and performance baselines.
- Typical/max record volume and task frequency.
- Required mobile columns by role.
- Whether every legacy filter/distribution remains operationally required.
- Draft recovery policy after session expiry.
- Approval of institutional copy “PORTAL RESMI BIDANG SMK”.
- Brand standards beyond current assets.

## 13. Do and do not

| Do | Do not |
| --- | --- |
| Use the placement lifecycle as a functional identity device | Add a world map merely because alumni work abroad |
| Put current scope and state near actions | Make users infer school/global scope from navigation alone |
| Use dividers and alignment before containers | Wrap every section in a rounded card |
| Show one stable semantic mapping | Cycle chart colors by item position |
| Tell users what was saved after partial failure | Collapse partial success into a generic error |
| Prioritize mobile fields by decision value | Squeeze the desktop table into a narrow viewport |
| Show only permitted next transitions | Render disabled actions without an explanation |
| Use real API data and approved copy | Invent alerts, risks, stats, deadlines, or policy text |

## 14. Evaluation plan

### Before Build

- Product owner approved the Modern Institutional Workspace refinement through the attached RYUX request on 2026-11-27.
- Confirm dashboard priorities, filter/report retention, mobile fields, and institutional copy.
- Review proposed tokens and sample structures with stakeholders.

### During Build

- Establish populated/error/empty/permission visual fixtures per role.
- Run unit/integration tests for authorization and transition logic.
- Run lint, typecheck, build, accessibility automation, and visual regression at target widths.
- Manually verify keyboard, focus, zoom/reflow, screen-reader names, and long-content behavior.

### Usability validation

Conduct 5–8 task sessions across the three roles where feasible:

- find an alumnus across schools and identify placement state;
- add an alumni record and recover from a simulated placement-save failure;
- update a valid placement transition;
- filter active students by an agreed operational criterion;
- export a scoped report;
- inspect an audit event and service status.

Measure completion, errors, hesitation, backtracking, and comprehension. Set quantitative improvement targets only after this baseline.

## 15. Approval gate

The Modern Institutional Workspace refinement was approved by the product owner on 2026-11-27, with the original production dashboard screenshot as primary visual authority. Implementation must preserve existing business rules, API contracts, permissions, features, and route behavior. Open product questions—including institutional-copy approval and unsupported filter/report capabilities—remain open and must not be invented during Build.

The old Next.js source remains untouched and is a reference only.

