# Design System — Alumni Mendunia

Status: **Implemented visual refinement — Modern Institutional Workspace**  
Goal: a small reusable system for an administrative product, not a broad brand library

## 1. System principles

1. **Semantic before decorative.** Tokens describe roles such as action, surface, warning, and danger—not page-specific colors.
2. **Structure before container.** Prefer headings, spacing, rules, and bands; introduce a panel only when it creates a meaningful boundary.
3. **One component, one contract.** Form fields, dialogs, empty states, and status labels have consistent semantics and behavior.
4. **Density is controlled.** Compact data views must retain 44 px interactive targets and readable type.
5. **States are part of the component.** Loading, empty, error, disabled, focus, permission, and partial success are specified with the main state.

## 2. Foundations

### 2.1 Color roles

| Token | Value | Role |
| --- | --- | --- |
| `color-canvas` | `#F5F7FA` | Application background |
| `color-surface` | `#FFFFFF` | Primary work surface |
| `color-surface-subtle` | `#F0F4F7` | Quiet grouped region, zebra row, skeleton |
| `color-surface-selected` | `#E8F4F5` | Selected row/control background |
| `color-text` | `#172B43` | Primary text |
| `color-text-muted` | `#66788A` | Supporting text |
| `color-nav` | `#173653` | Navigation and institutional anchor |
| `color-accent-teal` | `#00858D` | Progress/data accent without white text |
| `color-action` | `#007B82` | Primary action and selected control; darkened from the accent for AA contrast |
| `color-action-hover` | `#006F76` | Primary action hover/pressed |
| `color-focus` | `#087E8B` | Focus ring |
| `color-border` | `#E4EAF0` | Region/divider border; not the only control boundary |
| `color-control-border` | `#8496A8` | Input/control boundary |
| `color-success` | `#16A078` | Success accent/icon |
| `color-success-text` | `#0B6D52` | Confirmed/success text |
| `color-warning` | `#E7A13B` | Warning accent/icon |
| `color-warning-text` | `#85570B` | Requires-attention text |
| `color-danger` | `#DC5656` | Danger accent/icon |
| `color-danger-text` | `#A33636` | Destructive/error text and button |
| `color-info` | `#315F87` | Informational state |

Light semantic backgrounds pair with their named dark text foreground; brighter semantic tokens are reserved for icon and visual accents.

Verified contrast ratios against white:

| Foreground | Ratio | Intended use |
| --- | ---: | --- |
| `#172B43` | 14.35:1 | Body text |
| `#66788A` | 4.55:1 | Supporting text |
| `#173653` | 12.43:1 | Navigation/text |
| `#007B82` | 5.05:1 | Action background with white text |
| `#087E8B` | 4.81:1 | Focus/meaningful graphic |
| `#8496A8` | 3.04:1 | Essential control boundary |
| semantic text foregrounds | 6.24–6.74:1 | Status text/icons |

Contrast values are token-level checks. Final combinations, disabled states, charts, overlays, and focus on non-white surfaces still require automated and visual QA.

### 2.2 Typography

Use existing assets to reduce payload and migration risk.

| Token | Family | Size / line height | Weight | Use |
| --- | --- | --- | ---: | --- |
| `type-display` | Plus Jakarta Sans | 32 / 40 | 700 | Rare authentication/product statement |
| `type-page-title` | Plus Jakarta Sans | 26 / 34 | 700 | Page title |
| `type-section-title` | Plus Jakarta Sans | 18 / 26 | 700 | Major section |
| `type-subsection` | Plus Jakarta Sans | 16 / 24 | 600 | Subsection/panel title |
| `type-body` | Inter | 16 / 24 | 400 | General copy/forms |
| `type-body-strong` | Inter | 14 / 20 | 600 | Labels and emphasized data |
| `type-ui` | Inter | 14 / 20 | 500 | Buttons, tabs, compact controls |
| `type-caption` | Inter | 12 / 18 | 400–600 | Metadata; never essential body content alone |
| `type-metric-primary` | Plus Jakarta Sans | 32 / 32 | 700 | Six primary alumni lifecycle totals |
| `type-metric-supporting` | Plus Jakarta Sans | 24 / 32 | 700 | Supporting student/report totals; intentionally quieter than lifecycle totals |

Use tabular numerals for counts, dates, and aligned numeric columns. Avoid uppercase for sentences; short eyebrow labels may use uppercase only when they remain readable and meaningful.

### 2.3 Spacing

Base unit: 4 px.

| Token | Value | Typical use |
| --- | ---: | --- |
| `space-1` | 4 | Tight icon/text gap |
| `space-2` | 8 | Related inline items |
| `space-3` | 12 | Compact control group |
| `space-4` | 16 | Field/row padding |
| `space-6` | 24 | Section internal spacing |
| `space-8` | 32 | Major section gap |
| `space-10` | 40 | Page rhythm |
| `space-12` | 48 | Large breakpoint spacing only |

Do not add new intermediate values without a demonstrated layout need.

### 2.4 Radius and elevation

| Token | Value | Use |
| --- | ---: | --- |
| `radius-control` | 10 | Inputs, buttons, compact controls |
| `radius-panel` | 12 | Meaningful bounded panels |
| `radius-overlay` | 16 | Dialogs and drawers |
| `radius-pill` | 999 | Status/chip only |
| `shadow-surface` | `0 1px 2px rgba(23,43,67,.04), 0 8px 22px rgba(23,43,67,.035)` | Bounded dashboard/data surface |
| `shadow-overlay` | `0 22px 70px rgba(11,32,52,.24)` | Dialog/drawer |
| `shadow-float` | `shadow-overlay` | Menus/popovers |

White data surfaces use `shadow-surface`; flat internal groups use dividers only. Stronger shadows remain exclusive to overlays and floating controls.

### 2.5 Grid and shell

- 12-column content grid on desktop; 8 columns on tablet; 4 columns on mobile.
- Desktop navigation rail: 288 px at 1280 px and above.
- Compact desktop rail: 256 px from 1024–1279 px.
- Below 1024 px: navigation becomes a modal drawer with focus trap, Escape close, and focus return.
- Desktop page gutter: 32 px; tablet: 24 px; mobile: 16 px.
- Data pages use the available work width; reading-heavy content should cap line length near 70 characters.

### 2.6 Responsive breakpoints

These are proposed content thresholds, not device labels:

| Breakpoint | Value | Expected change |
| --- | ---: | --- |
| `bp-sm` | 480 px | Stack compact field pairs; preserve identity in authentication |
| `bp-md` | 768 px | Two-column forms may begin; toolbars may wrap |
| `bp-lg` | 1024 px | Persistent navigation begins; detail rail becomes available |
| `bp-xl` | 1280 px | Full navigation and wider multi-region dashboard |

Validate at 320, 390, 768, 1024, 1280, 1440, and 1920 px, plus intermediate widths where wrapping changes.

## 3. Layout patterns

### App shell

- Skip link is the first focusable element.
- Role-aware module navigation is separate from account utilities.
- Mobile drawer is modal; desktop rail is not.
- Page title and one-sentence context identify scope, especially “own school” versus “all schools”.

### Page header

- Left: breadcrumb/back navigation where needed, page title, scope/supporting text.
- Right: one primary action at most; secondary actions use quieter buttons or a labelled menu.
- Do not place summary metrics in the page-header action area.

### Toolbar

- Search, filters, result count, and reset form one region with an accessible name.
- Active filters are visible and individually removable when practical.
- Mobile uses a search field plus a labelled filter button showing active count; filters open a drawer or disclosure.

### Main/detail rail

- Details use a flexible main column and a 300–360 px side rail for status, actions, and help.
- At less than 1024 px, side-rail content moves into the main flow in priority order.

## 4. Component patterns

### 4.1 Button

Variants: primary, secondary, quiet, danger, icon-only (only for universally understood actions with accessible name).

States: default, hover, focus-visible, active, disabled, loading. Loading preserves button width and exposes an updated accessible name or live status. Do not use icon-only primary actions.

### 4.2 Form field

Contract:

- visible `label` associated using `for`/`id`;
- required state conveyed in text or symbol with an explanation;
- optional helper text before errors;
- error ID referenced by `aria-describedby` and `aria-invalid="true"`;
- stable layout that does not hide previously entered input;
- first invalid field receives focus after submit;
- sensitive values support appropriate show/hide controls without exposing content by default.

Field groups use `fieldset`/`legend` when controls answer one question. Date dependencies and conditional requirements are explained before submission.

### 4.3 Data table and record list

Desktop table:

- semantic `table`, `caption` or accessible name, scoped headers;
- sortable headers announce state;
- status and critical actions are not color-only;
- rows are links only when the whole row has one unambiguous destination;
- action menus are keyboard operable and return focus.

Mobile record list:

- show identity, scope/school, current status, one date or secondary fact, and a clear detail action;
- do not copy every desktop column into a card;
- preserve filter/sort context on return.

### 4.4 Status badge

Status badges combine concise Indonesian text with semantic foreground/background. Lifecycle states require a documented mapping. “Unknown” or missing data is neutral, never green. Internal enum values are not shown directly.

### 4.5 Placement status rail

- Shows actual lifecycle history, timestamps, and current status.
- Separates completed history from the next permitted action.
- Cancelled is a terminal branch, not simply the final success step.
- Aggregated pipelines appear only when counts are available and definitions are stable.
- Never implies a transition that the role cannot perform.

### 4.6 Dialog

Use a true modal only when the user must decide before continuing.

- Focus moves to dialog title or first safe control.
- Focus is trapped; Escape closes when safe; close returns focus to trigger.
- Title names the outcome, e.g. “Batalkan keberangkatan?”
- Body states consequence and preserved data.
- Final action label names the result, e.g. “Batalkan keberangkatan”, not “Ya”.
- Destructive action is visually distinct and never the default focused action unless justified.

Use the existing Radix primitives rather than maintaining custom modal behavior.

### 4.7 Tabs

Use tabs only for peer views of one context, such as monitoring Summary / Audit / Health. Implement `tablist`, `tab`, and `tabpanel` relationships, roving arrow-key navigation, `aria-controls`, and a visible focus style. On narrow screens, allow horizontal scrolling with a visible edge cue or switch to a labelled select if labels do not fit.

### 4.8 Feedback and notifications

- Inline alert: tied to the affected section or form.
- Toast: confirms background or nonblocking success; never the only record of partial failure.
- Partial success: explicitly list what was saved, what was not, and the next safe action.
- Persistent system issue: top-of-content banner with retry or support path.

### 4.9 Empty, no-results, error, and permission states

These are separate components/states:

| State | Message answers | Action |
| --- | --- | --- |
| First-use empty | What belongs here? | Authorized create/import action if it exists |
| No results | Which search/filter removed results? | Clear search/filter |
| Error | What failed and what is safe? | Retry; preserve filters/input |
| Permission | Why is access unavailable? | Return to an allowed destination |
| Session expired | What happened to work? | Sign in; disclose whether input was preserved |

No state invents policy or offers an action the user cannot perform.

### 4.10 Loading

Use shape-matching skeletons for dashboard, table, detail, and form initialization. Skeletons are `aria-hidden`; a concise live status announces loading. Respect `prefers-reduced-motion`. Avoid indefinite decorative shimmer.

## 5. Interaction states

Every interactive component must define:

- default;
- hover where pointer is present;
- `focus-visible` independent of hover;
- pressed/selected;
- disabled with a reason when the reason is not obvious;
- loading without duplicate submission;
- success/partial success/error;
- permission-restricted behavior.

Focus rings use `color-focus` with at least a 2 px visible outline and sufficient separation from the component boundary.

## 6. Motion

- Level: L1, functional only.
- Durations: 120 ms for control feedback; 160–180 ms for menus/drawers.
- Easing: simple deceleration on entry and acceleration on exit.
- Allowed: focus/selection feedback, menu/drawer transition, progress update where state changes.
- Avoid: animated counters, decorative page transitions, floating cards, parallax, and looping dashboard motion.
- Reduced motion: remove translation/scale and use immediate or short opacity changes.

## 7. Iconography and data graphics

- Use Lucide consistently where an icon improves recognition.
- Icons do not substitute for labels in critical actions.
- The six dashboard lifecycle metrics use pastel semantic icon circles to speed status recognition; other metrics remain text-first unless the icon has the same functional role.
- Data graphics must include labels, values, units, scope/period, and an accessible text or table equivalent.
- Zero must render as zero; visual minimum widths may apply only to positive nonzero values.

## 8. Component reuse plan

| Current asset/pattern | Proposed treatment |
| --- | --- |
| Role-aware shell | Retain behavior; revise width, hierarchy, drawer semantics |
| `RequestState`, `Empty`, `StatusPill` patterns | Consolidate into explicit state and semantic-status contracts |
| Native forms | Retain; repair labels, descriptions, errors, and focus |
| Radix primitives | Prefer for dialog, tabs, popover, and menu behavior |
| React Hook Form + Zod | Retain for form state and validation |
| TanStack Table | Use where sorting/filtering/pagination complexity justifies it |
| Dashboard lifecycle totals | `DashboardMetricCard`: six comparable API-backed peers, 3-up desktop, 2-up tablet and 390 px, 1-up at 320 px |
| Dashboard evidence | `DashboardPanel`, `DashboardProgressList`, and `DashboardRankList`: one panel contract with content-specific internals |

## 9. Quality gates before a component is complete

- Keyboard behavior verified without a pointer.
- Accessible name, role, state, error relation, and focus return verified.
- 320/390/768/1024/1280/1440/1920 layouts visually reviewed.
- Populated, loading, empty, no-results, error, permission, and long-content states reviewed where applicable.
- Contrast and touch targets checked.
- No raw enum, object ID, fictitious content, or unexplained chart color exposed.
- Role and transition tests remain green.

