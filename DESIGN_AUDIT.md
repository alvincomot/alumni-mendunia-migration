# Design Audit — Alumni Mendunia

Status: **Analyze complete; based on repository evidence**  
Audit date: 2026-11-27  
Scope: current React target plus the read-only legacy Next.js application. No production users, analytics, or live production data were inspected.

## 1. Executive finding

The current target is functionally coherent and already preserves important foundations: role-aware navigation, guarded mutations, a restrained navy/teal palette, consistent type families, and explicit state branches. Its central design problem is not a lack of polish. It is a lack of prioritization.

The dashboard, reports, and several data areas give many blocks the same white-card treatment and visual weight. This flattens operational hierarchy, makes the interface resemble a generic generated admin template, and obscures the difference between “information”, “requires attention”, and “can be acted on”. The redesign should therefore be task-first and record-first, not a cosmetic reskin.

## 2. Audit method and confidence

Inspected evidence included:

- current routes, shell, authorization policy, page components, CSS, and form/action components in `frontend/src`;
- migration inventories, authorization matrix, feature-parity matrix, and visual-parity report;
- current desktop/mobile login screenshots and the current dashboard screenshot;
- legacy routes and representative pages/components for dashboard, alumni, active students, reports, and monitoring;
- legacy visual-reference screenshots as visual evidence only, never as factual data.

| Confidence | Meaning |
| --- | --- |
| Strong | Confirmed by more than one source or by implemented behavior and documentation |
| Moderate | Confirmed by one implementation artifact or screenshot |
| Thin | Design inference requiring user or operational validation |

Visual QA is **verified** for the supplied current login and dashboard screenshots. It is **not verified** for the remaining current pages because no running backend/session was available during this documentation phase. Those findings are code-based and labelled accordingly.

## 3. What should be preserved

| Finding | Evidence | Confidence |
| --- | --- | --- |
| Role-aware navigation and page guards are aligned with the authorization matrix. | `frontend/src/lib/auth-policy.ts`, routes, authorization matrix | Strong |
| The backend is treated as the authorization authority. | frontend API handling and migration docs | Strong |
| Navy and teal create a credible institutional starting point without relying on gradients. | current CSS and screenshots | Strong |
| Heading/body typography is restrained and suitable for administration. | Plus Jakarta Sans + Inter in current CSS | Strong |
| Login desktop clearly separates product context from the credential task. | `login-desktop-current.png` | Moderate |
| Focus styles, a skip link, native elements, 44 px controls, and reduced-motion spinner handling already exist. | current CSS/components | Strong |
| Pages explicitly branch for loading, error, empty, and permission states. | target page components | Strong |
| Partial-success handling in alumni creation protects already-saved identity data. | target alumni form/actions | Strong |

## 4. Priority findings

### P0 — Preserve before changing

#### Authorization and transition rules

The current UI correctly differentiates petugas sekolah, admin Dinas, and viewer Dinas, and guards placement transitions. Any redesign that moves actions must preserve these controls and their backend checks.

Risk if missed: unauthorized or invalid mutations.  
Evidence: strong.

#### Partial-save recovery

Alumni identity may be successfully stored while placement saving fails. A redesigned flow must not imply that the whole operation failed or encourage duplicate identity creation.

Risk if missed: duplicate or inconsistent records.  
Evidence: strong.

### P1 — Resolve in the first design/build increment

#### 1. Dashboard hierarchy is flattened by repeated equal cards

The current dashboard displays six equal alumni metric cards, a country panel, ranking panels, recent activity, then a nested active-student summary containing six more equal cards. Icons in colored circles and identical surfaces repeat regardless of meaning.

Impact: totals compete with actionable conditions; scan cost rises; product identity becomes generic.  
Evidence: observed in `dashboard-smoke.png` and `frontend/src/pages/dashboard.tsx`; strong.

Recommendation: replace the equal-card grid with a role-aware attention region, a compact metric strip, one meaningful status pipeline, and evidence lists. Do not invent alerts; derive them only from available API fields or omit them.

#### 2. Legacy filter capabilities are missing from current list pages

Current alumni and active-student pages expose name search, while legacy source includes role-aware filters such as school, graduation year, country, placement status, grade, and training/placement state.

Impact: Dinas users cannot efficiently narrow large cross-school data sets; parity is reduced.  
Evidence: current and legacy source comparison; strong.

Recommendation: restore only filters supported by target APIs, show active-filter count, make reset explicit, and persist filters in the URL where safe.

#### 3. Form labels and error relationships are not fully semantic

Several visible labels are spans or unassociated labels while controls rely on `aria-label`. Error messages use `role="alert"`, but fields do not consistently expose `aria-invalid` and `aria-describedby`.

Impact: weaker screen-reader navigation and error recovery.  
Evidence: current alumni/student form components; strong.

Recommendation: use real `label`/`htmlFor` relationships, stable help/error IDs, `aria-invalid`, and focus the first invalid field after submit.

#### 4. Confirmation surfaces do not consistently manage focus

Alumni, student, and school confirmations are inline panels or `role="dialog"` regions without a consistent modal contract, focus entry, focus trap, Escape handling, and focus return.

Impact: keyboard and assistive-technology users may lose context; destructive/irreversible choices feel inconsistent.  
Evidence: current action components; strong.

Recommendation: use the existing Radix dialog primitive for true modal confirmations and inline disclosure only for reversible, local edits.

#### 5. Mobile data pages retain desktop-width tables

Tables use large minimum widths and a horizontal-scroll wrapper. Containment prevents page-level overflow, but mobile users still must pan through many columns.

Impact: slower lookup and harder row/action association.  
Evidence: current CSS/components; strong. Actual visual quality outside supplied screenshots is not verified.

Recommendation: define priority columns by role and switch to record-summary rows on small screens. Retain horizontal comparison tables only where side-by-side comparison is essential.

#### 6. Zero-value monitoring bars are visually nonzero

Monitoring code applies `Math.max(3, ...)` to bar widths, so a zero count can still render as a 3% bar.

Impact: the chart visually misstates data.  
Evidence: `frontend/src/pages/monitoring.tsx`; strong.

Recommendation: render zero as zero width with a textual zero value; reserve minimum visible width only for positive nonzero values and disclose the scale.

### P2 — Resolve as components are consolidated

#### 7. Surface, radius, and elevation language lacks hierarchy

Nearly every section is a rounded, bordered white panel. Nested cards appear inside larger cards, while controls, evidence, and summaries share similar containers.

Impact: visual grouping is ambiguous and the UI feels templated.  
Evidence: current screenshots and CSS; strong.

Recommendation: use page background, dividers, bands, and table regions before reaching for cards. Reserve elevated surfaces for overlays and high-priority attention.

#### 8. Status color semantics are too weak

The current generic status pill uses one teal treatment for different statuses. Text prevents a color-only failure, but meaningful differences are not quickly scannable.

Impact: slower status recognition and weaker risk signalling.  
Evidence: current shared record components; strong.

Recommendation: map lifecycle, success, warning, neutral, and destructive states to named semantic tokens; always retain text/icon meaning.

#### 9. Chart colors cycle without an explained meaning

Dashboard bars use positional color cycling rather than semantic or categorical mapping.

Impact: color may imply a distinction that the data does not contain.  
Evidence: current CSS; strong.

Recommendation: one default series color, or a documented categorical palette with a legend and stable mapping.

#### 10. Empty states conflate “no data” and “no search results”

The shared list empty state asks users to alter search or wait, regardless of whether no records exist or filters removed all results.

Impact: unclear next action and missed role-appropriate creation path.  
Evidence: `frontend/src/pages/records.tsx`; strong.

Recommendation: provide distinct first-use, no-results, restricted, and temporarily unavailable states. Offer create actions only to roles that may create.

#### 11. Loading does not preserve page shape

Pages generally show a centered spinner card instead of route-specific skeletons.

Impact: layout shift and poor sense of progress on data-heavy pages.  
Evidence: current components; strong.

Recommendation: use reduced-motion-safe skeletons that reflect the intended table, detail, or dashboard shape.

#### 12. Feedback is local but has no shared notification contract

The current target uses inline success/error messages in individual pages and actions; no shared toast or notification-region pattern was found.

Impact: feedback placement, announcement, persistence, and partial-success treatment can diverge as the product grows.  
Evidence: search across current frontend components; strong.

Recommendation: keep field/section errors inline, define a shared live-region contract, use transient notifications only for nonblocking confirmation, and keep partial failure persistently visible.

#### 13. Raw system terms leak into user-facing content

School account states such as `UNCLAIMED` and `PENDING_ACTIVATION`, raw object IDs in audit tables, and ISO dates in supporting monitoring copy can appear without translation or formatting.

Impact: increased cognitive load for nontechnical users.  
Evidence: current target pages; strong.

Recommendation: map internal values to Indonesian labels, format dates in the user’s locale, and show technical IDs only in an explicit technical-detail disclosure.

#### 14. Monitoring tabs lack a complete tab contract

Tab triggers expose `role="tab"` and `aria-selected`, but the implementation does not consistently provide associated tab panels, `aria-controls`, and roving keyboard behavior.

Impact: incomplete keyboard/screen-reader behavior.  
Evidence: current monitoring page; strong.

Recommendation: use an accessible tabs primitive or implement the full ARIA pattern.

#### 15. Mobile login loses the strongest identity cue

The desktop hero/logo region is hidden on mobile, leaving a centered credential card and significant empty space. The eyebrow is the main remaining institutional cue.

Impact: reduced trust and product recognition on small screens.  
Evidence: `login-mobile-current.png`; strong.

Recommendation: preserve a compact logo/product header and short context above the form; remove unused vertical space.

### P3 — Validate before treating as a defect

#### Dashboard attention model

It is inferred that users benefit more from exceptions and pending work than from a large metric grid. The repository supports the workflow logic, but actual task frequency and operational urgency are unknown.

Evidence: thin-to-moderate. Validate through 5–8 task-based sessions across roles before final prioritization.

#### Information density

The existing product description calls for efficient daily workflows and users may be nontechnical or older. A compact-but-legible density is recommended, but preferred density has not been tested.

Evidence: thin. Test compact and comfortable row-density options.

## 5. Feature-parity findings by area

| Area | Legacy capability found | Current target state | Design implication |
| --- | --- | --- | --- |
| Dashboard | Filters and school-user quick actions | Summary content without equivalent control/action emphasis | Reinstate only supported filters/actions and make them role-aware |
| Alumni list | School, graduation year, country, status and sort controls | Name search | Filtering is a core Dinas workflow, not optional decoration |
| Active students | School, grade, training/placement filters and distributions | Name search and table | Restore supported filters; avoid reintroducing charts with no operational use |
| Reports | School, country, graduation-year, and work-sector distributions | Six metrics, table, CSV | Define which breakdowns drive decisions before rebuilding charts |
| Monitoring | Summary, audit list plus audit detail, health | Summary/audit/health without legacy detail panel | Use master-detail for audit evidence and avoid raw identifiers |

This table does not authorize blindly copying the legacy UI. It identifies capabilities that need an explicit keep/change/drop decision.

## 6. Heuristic assessment

| Dimension | Current assessment | Main evidence |
| --- | --- | --- |
| Product fit | Moderate | Core roles and rules are represented; task prioritization is weak |
| Information architecture | Moderate | Modules are understandable; cross-school filtering and detail pathways need work |
| Visual hierarchy | Weak–moderate | Repeated equal cards flatten importance |
| Consistency | Moderate | Shared patterns exist, but action/dialog/state implementations diverge |
| Content clarity | Moderate | Indonesian copy is generally direct; raw statuses/IDs and generic confirmations remain |
| Accessibility | Moderate | Good base semantics/focus, with form, tab, dialog, and mobile-drawer gaps |
| Responsive behavior | Moderate | Shell adapts; data views rely too heavily on horizontal table scroll |
| Error recovery | Moderate | State branches and partial-save messages exist; retry/focus/preservation are inconsistent |
| Product identity | Moderate | Brand colors/logo are present; dashboard composition is generic |

## 7. Recommended redesign brief

Redesign the application as a **role-aware operational ledger**:

- lead with current work and evidence, not decorative totals;
- preserve a compact navigation shell and strong institutional identity;
- make records, status, ownership, and next valid actions easy to scan;
- restore supported filtering and reporting capabilities deliberately;
- use a small semantic design system rather than a large visual component catalogue;
- treat mobile as a prioritization problem, not merely a narrower desktop table;
- make success, partial success, error, empty, no-results, permission, and session states first-class.

## 8. Validation required before Build

1. Approve one visual direction.
2. Confirm role-specific dashboard priorities and mobile-critical columns.
3. Confirm whether the legacy filters/reports are still required and supported by target APIs.
4. Confirm approved institutional copy and any brand constraints.
5. Run task-based usability checks with at least one user from each role; ideally 5–8 sessions total.
6. Capture visual baselines for all populated/error/empty/responsive target routes before implementation.

