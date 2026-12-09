# Screen Specifications — Alumni Mendunia

Status: **Approved screen specification; Modern Institutional Workspace refinement implemented**  
Rule: where a data field or capability is marked “subject to API support”, it must not be faked in UI.

## 1. Global behavior

### Application shell

- Show only destinations allowed for the authenticated role.
- Identify scope in the page context: own school for petugas sekolah, cross-school for Dinas roles.
- Keep global alumni search only if users understand its scope; otherwise move search into the Alumni module. This is a usability-test decision.
- Desktop navigation is persistent. Below 1024 px it becomes a modal drawer with focus trap, Escape close, overlay close, and focus return.
- The main content target follows the skip link and receives focus after route changes when appropriate.

### Shared states

- **Loading:** shape-matching skeleton plus concise live status.
- **First-use empty:** explain the data set and offer an authorized create action.
- **No results:** state that filters/search removed all results; show clear/reset action.
- **Error:** preserve current query/input, identify affected region, and provide retry.
- **Permission:** remove unavailable controls; direct accidental deep links back to an allowed page.
- **Session expired:** explain whether unsaved form input was preserved before routing to sign-in.
- **Long content:** names, schools, companies, emails, and destination labels wrap without covering actions.

## 2. Login (`/auth/login`)

### Hierarchy

1. desktop contextual statement “ALUMNI / SMK / MENDUNIA”;
2. “Masuk ke sistem” task title;
3. School / Dinas mode selection;
4. mode-specific identity and password progression;
5. recovery or activation path;
6. privacy/supporting institutional context if approved.

### Actions and content

- Primary: continue/resolve NPSN or sign in, depending on step.
- Secondary: switch login mode, recover password, request school activation.
- Do not display a password field until the school account state requires it.
- Preserve entered NPSN or email when an error is recoverable.
- Do not render the image logo on the login page; desktop identity is carried by the stacked typographic statement.

### States

- Loading: disable duplicate submit and announce resolution/sign-in progress.
- Empty: not applicable.
- Error: security-safe message, recovery path, and focus on the summary or invalid field.
- Permission: authenticated users are redirected to their allowed start page.
- Responsive: desktop uses the contextual split layout; mobile hides the contextual statement and uses one focused form column without a repeated logo or excessive blank space.

## 3. School activation (`/auth/school-activation`)

### Hierarchy and actions

- Title and school identity/NPSN context.
- Explain that an activation link will be sent only using existing backend behavior; do not reveal a private destination unnecessarily.
- Primary: request activation link.
- Secondary: return to login or correct NPSN.

### States

- Loading: button-local status with duplicate prevention.
- Success: confirm request outcome and next action; do not claim delivery if API confirms only request acceptance.
- Error: distinguish invalid/expired/rate-limited/unavailable only when backend safely exposes that distinction.
- Permission: active accounts are directed to sign-in rather than offered activation.
- Responsive: single readable column, maximum comfortable line length.

## 4. Account recovery (`/auth/school-recovery`, `/auth/dinas-recovery`)

### Hierarchy and actions

- Identify school or Dinas recovery mode.
- Primary: request recovery.
- Secondary: return to login.
- Keep security copy neutral; never confirm that an email/account exists unless current policy permits it.

### States

- Loading and success use stable layout so repeated clicks are avoided.
- Empty: not applicable.
- Error: preserve identity input and provide safe retry.
- Permission: a signed-in user may return to the application or sign out before recovery.
- Responsive: one column; links remain at least 44 px high when used as controls.

## 5. Password update (`/auth/update-password`)

### Hierarchy and actions

- Reason/context: required account security step.
- New password, show/hide control, requirement guidance, confirmation.
- Primary: save password.
- Secondary: sign out.

### States

- Loading: prevent duplicate save.
- Error: associate each validation error with its field; focus first invalid field.
- Success: route to dashboard with an accessible confirmation.
- Permission: users who do not require the change are redirected to dashboard.
- Responsive: centered single column; keyboard and password-manager friendly.

## 6. Dashboard (`/dashboard`)

### Hierarchy

1. authorized quick actions in a compact row; the semantic page title remains visually hidden;
2. six comparable alumni lifecycle totals from `/api/dashboard`;
3. country distribution for secured placements, including count and percentage of returned destinations;
4. graduation-cohort evidence paired with active-student evidence for petugas or top-school evidence for Dinas;
5. full-width recent status activity.

### Actions and content

- Petugas primary: add alumni; Data Alumni is secondary.
- Dinas and Viewer: Data Alumni is secondary navigation; no mutation action is introduced.
- The legacy-looking Filter control is a disclosure that explains the supported path to detailed alumni data. It must not filter or relabel aggregate totals until `/api/dashboard` supports a verified filter contract.
- Viewer: no mutation action.
- Metrics use `DashboardMetricCard` in this fixed order: Total Alumni, Persiapan Berangkat, Aktif Bekerja, Selesai Kontrak, Batal Berangkat, Belum Ada Penempatan.
- Country percentages use the sum of destination rows returned by the API.
- Dashboard panels use real API rows only; screenshot/reference values are never copied.
- Ranking and student-summary panels use a 304 px desktop viewport with contained vertical scrolling; recent activity uses a 400 px desktop viewport. They expand naturally below 1024 px.
- Do not render invented “at risk”, “overdue”, or performance metrics.

### States

- Loading: skeleton preserves the dashboard card/panel mass without showing fake values.
- Empty: explain absence within scope; petugas may receive authorized create action.
- Error: region-level retry when some dashboard data succeeds; full-page error only when core scope cannot load.
- Permission: each role sees only allowed actions/data scope.
- Responsive: KPI cards are 3-up on wide desktop, 2-up on tablet and 390 px, and 1-up at 320 px; all panels become one priority stream; progress bars retain text labels and values.

## 7. Alumni management (`/dashboard/alumni`)

### Hierarchy

1. page title, scope, result count;
2. authorized “Tambah alumni” action;
3. search and supported filters;
4. active-filter summary;
5. results table/record list;
6. pagination.

### Actions and content

- Primary for petugas: add alumni. Dinas roles have no mutation primary action.
- Secondary: search, filter, sort, open detail, clear filters.
- Proposed filters, subject to target API support: school (Dinas), graduation year, country, placement status.
- Preserve query/filter state in the URL where privacy and API behavior allow.
- Desktop priority fields: alumni identity, school (Dinas), graduation year, placement status, country/company where available, updated date.
- Mobile priority fields must be confirmed by role; proposed minimum is identity, school/scope, current status, and one placement fact.

### States

- Loading: table/list skeleton.
- Empty: distinguish no alumni from no matching results.
- Error: retry without discarding query/filter state.
- Permission: all three roles may read according to scope; only petugas sees create/edit actions.
- Responsive: record summaries below 768 px; comparison table may be explicitly opened if needed.

## 8. Alumni registration (`/dashboard/alumni/new`)

### Hierarchy

1. back navigation and task title;
2. short explanation of the two related saves;
3. identity and education fields;
4. placement fields;
5. review of essential values;
6. save action and outcome.

### Actions and content

- Primary: save alumni and placement according to the existing API sequence.
- Secondary: cancel/back; do not silently discard entered data.
- Use grouped sections rather than a card around every field group.
- Conditional fields explain requirements before submission.
- If identity succeeds and placement fails, identify the saved alumni and provide a direct continuation path to placement; never invite duplicate creation.

### States

- Loading: initial data (options) and submit states are distinct.
- Empty: not applicable; unavailable select options are an error, not an empty state.
- Error: inline field errors plus summary; preserve all valid input.
- Permission: petugas only; other roles receive access-denied state and route back to alumni list.
- Responsive: one column on mobile; two-column field groups only when labels and controls retain adequate width; action bar remains reachable without obscuring content.

## 9. Alumni detail (`/dashboard/alumni/:id`)

### Hierarchy

1. identity, school/scope, graduation, current placement status;
2. allowed primary action;
3. identity and education details;
4. placement evidence;
5. placement status/history rail;
6. record metadata only when useful.

### Actions and content

- Petugas primary: next valid update/edit action; Dinas roles are read-only.
- Secondary: back to preserved list context, edit identity, inspect history.
- Internal IDs remain hidden unless required for support and then appear in a technical-details disclosure.
- Missing values use “Belum diisi” or an equivalent neutral label; they are not shown as success.
- When current placement is absent and no prior placement exists, keep the actual initial-placement form. At 768 px and wider, country, initial status, and placement confirmation share a three-column row; controls and actions span the card width. Do not fabricate populated placement facts.

### States

- Loading: record-detail skeleton with status rail placeholder.
- Empty/not found: distinguish missing record from restricted scope only when safe.
- Error: retry and preserved back path.
- Permission: hide mutations and explain read-only state only if needed; unauthorized deep links return to allowed list.
- Responsive: status/actions follow identity summary on mobile; anchored section index becomes a compact disclosure or sticky select only if tested.

## 10. Placement management (within alumni detail)

There is no separate target route; this is a bounded area of Alumni detail.

### Hierarchy and actions

- Current status and actual history first.
- Show only valid next transitions for the role and state.
- Confirm departure requires a date.
- Complete contract requires a date.
- Cancellation states consequence and is visually destructive.
- Primary action label names the transition: “Konfirmasi keberangkatan”, “Selesaikan kontrak”, or “Batalkan keberangkatan”.

### States

- Loading: disable repeated action and keep current status visible.
- Empty: no placement uses a neutral setup state; do not imply failure.
- Error: status remains unchanged visually until server confirmation; entered date is preserved where safe.
- Permission: Dinas readers see history but no transition controls.
- Responsive: history is vertical; dialog fits viewport and scrolls internally without hiding title/actions.

## 11. Active students (`/dashboard/murid-aktif`)

### Hierarchy

1. page title, scope, result count;
2. authorized add action;
3. search and supported filters;
4. results;
5. pagination.

### Actions and content

- Petugas primary: add active student.
- Secondary: filter, sort, view detail.
- Proposed filters, subject to target API support: school (Dinas), grade, training status, placement status, destination.
- Avoid aggregate charts unless they answer an agreed operational question.

### States

- Loading/no-data/no-results/error follow the Alumni list contract.
- Permission: all three roles read by scope; only petugas mutates.
- Responsive: record summaries prioritize name, school/grade, training/placement state, and one date/destination fact; confirm priorities with users.

## 12. Active-student registration and editing (`/dashboard/murid-aktif/new`, detail edit)

### Hierarchy and actions

- Identity and school context.
- Education/grade information.
- KJP and provider data.
- Training/placement state with conditional country/date fields.
- Review/save area.

### Business-aware interaction

- `BELUM` clears country and departure-plan date, with a clear warning before destructive clearing if existing values are present.
- `SUDAH` reveals and requires country and departure-plan date.
- KJP and provider requirements are visible before submit.
- Primary: save record. Secondary: cancel/back with unsaved-change protection when justified.

### States

- Loading: distinguish option loading from saving.
- Error: associate errors with fields, preserve valid values, focus first error.
- Permission: petugas only for create/edit.
- Responsive: one-column conditional sequence on mobile; avoid side-by-side dependencies that separate a question from its consequence.

## 13. Active-student detail (`/dashboard/murid-aktif/:id`)

### Hierarchy and actions

- Identity, school, grade, and current training/placement state.
- Education/KJP/provider details.
- Destination/departure plan when applicable.
- Petugas edit and delete actions; Dinas read-only.

### States

- Loading/not-found/error/permission follow Alumni detail.
- Delete uses a modal with the student identity, consequence, cancel as safe default, and focus return.
- Responsive: metadata is a definition list; actions remain clearly separated from read-only facts.

## 14. School management (`/dashboard/schools`)

### Hierarchy

1. scope/title and result count;
2. search and account-status filter if API supports it;
3. school table;
4. selected school/account action.

### Actions and content

- Admin Dinas primary action is the most common validated management task; until validated, keep actions at row/detail level rather than guessing a global primary.
- Show school identity, NPSN, mapped account status, contact/context fields actually returned, and permitted actions.
- Translate internal values such as `UNCLAIMED` and `PENDING_ACTIVATION` to Indonesian labels.
- State-changing confirmations name the school and resulting status.

### States

- Loading/no-results/error use shared patterns.
- Empty: explain that no school records are available; do not offer creation unless backend supports it.
- Permission: admin Dinas only.
- Responsive: school summary rows; NPSN remains copyable/readable; actions live in a labelled menu if numerous.

## 15. User management (`/dashboard/users`)

### Hierarchy

1. page title and scope;
2. create/invite action only if supported by existing endpoint;
3. search/filter;
4. users table;
5. user status/action context.

### Actions and content

- Admin Dinas only.
- Display name, email, mapped role, mapped account status, and relevant timestamps.
- Invitations/recovery/reset actions use precise labels and never expose tokens.
- Destructive or access-revoking actions require explicit consequence confirmation.

### States

- Loading/no-results/error follow shared patterns.
- Empty: explain the data set; offer supported add/invite action only.
- Permission: access-denied route back to dashboard.
- Responsive: identity and role first, status second, actions last; secondary timestamps move into detail/disclosure.

## 16. Reports (`/dashboard/reports`)

### Hierarchy

1. report scope, period, and last refresh;
2. filters supported by the report endpoint;
3. concise summary metrics;
4. distributions or ranked evidence that answer agreed questions;
5. detailed table;
6. export action with explicit scope.

### Actions and content

- Primary: “Ekspor CSV” only when the export is a central task; label the active scope/filters near it.
- Secondary: adjust filters, sort, inspect a record.
- Legacy source includes distributions by school, country, graduation year, and work sector. These are candidates, not automatic requirements; confirm decision value and API support before restoring.
- Charts include values, units, labels, period, scope, and a tabular/text equivalent.

### States

- Loading: preserve report shape and filter values.
- Empty: “no data for this scope/period”, not a generic error.
- Error: report and export failures may be separate; do not disable already-loaded evidence unnecessarily.
- Permission: admin and viewer Dinas only.
- Responsive: summaries stack; wide report table remains an explicit comparison region or becomes record summaries; exports remain available without sticky overlap.

## 17. Monitoring (`/dashboard/monitoring`)

### Hierarchy

- Peer tabs: Summary, Audit activity, Service health.
- Persistent scope/period and last-updated context.
- Each view has one main evidence area and a detail region where needed.

### Summary

- Show request volume/error/latency values only as returned and defined by backend.
- Zero renders as zero, never a minimum nonzero bar.
- Prefer labelled rows or simple bars over decorative charting.

### Audit activity

- Master-detail: event list plus selected event detail on wide screens; sequential list/detail on mobile.
- Human-readable actor, action, target, time, and outcome are primary.
- Raw IDs/payloads live in a technical disclosure when authorized.

### Service health

- Show actual service checks, last check, status, and safe troubleshooting context.
- Do not imply uptime commitments that are not defined.

### States

- Loading: tab-specific skeleton; changing tabs does not blank the entire shell.
- Empty: no events in period versus no monitoring data are distinct.
- Error: retry per tab; audit must also provide retry.
- Permission: admin Dinas only.
- Responsive: accessible tabs scroll or adapt; audit detail follows selected row; graphs have text alternatives.

## 18. Global exceptional states

### Access denied

- Clear title, brief reason without exposing policy internals, and one route to an allowed destination.
- No request-access promise unless such a workflow exists.

### Not found

The current catch-all redirects to dashboard. Proposal: provide a lightweight not-found screen when the route is genuinely invalid, while record-specific missing states remain in their modules. This improves orientation but requires owner approval.

### Session expiry

- Stop mutations.
- Explain whether form/query state remains.
- Provide sign-in action and a safe way back to the intended route.
- Never promise draft recovery unless implemented and tested.

### Network interruption

- Preserve loaded data as visibly stale when technically safe; otherwise show retry without discarding user input.
- This behavior is a proposal and depends on API/cache strategy.

## 19. Content rules

- Use formal, direct Indonesian and “Anda” where a subject is needed.
- Name outcomes: “Simpan alumni”, “Konfirmasi keberangkatan”, “Nonaktifkan akun”.
- Avoid generic confirmations such as “Ya, konfirmasi”.
- Translate enums; do not expose implementation vocabulary.
- Dates use Indonesian locale and an unambiguous format. Add time zone when operationally relevant.
- Error copy distinguishes what happened, what was saved, and what the user can do next.
- Do not invent policies, deadlines, support channels, risk categories, or statistics.

## 20. Acceptance checklist per screen

- Role and scope are correct.
- Primary action is present only when authorized and evidence-supported.
- Loading, empty, no-results, error, permission, and long-content states have been inspected.
- Keyboard and screen-reader relationships are complete.
- Mobile priority order is intentional.
- Business rules and partial-success behavior are preserved.
- No fictitious data or misleading visualization appears.

