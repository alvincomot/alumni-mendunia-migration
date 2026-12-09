# Product Context — Alumni Mendunia

Status: **Analyze complete; Direction A approved for Build on 2026-11-27**  
Last reviewed: 2026-11-27  
Evidence boundary: current React target, migration documents, and the read-only legacy Next.js source. No production analytics or user interviews were available.

## 1. Product definition

Alumni Mendunia is an administration and monitoring application for SMK alumni from DKI Jakarta who are preparing for, undertaking, or have completed overseas employment. The same product also records active students as an upstream data set for preparation and placement monitoring.

The product is not a public marketing site. Its core value is accurate record maintenance, controlled access by role, legible operational status, and trustworthy reporting.

| Item | Confirmed context |
| --- | --- |
| Product | Alumni Mendunia / Alumni Mendunia SMK |
| Product type | Education administration and alumni data management |
| Target frontend | React + Vite + TypeScript |
| Target backend | Laravel 13 |
| Target database | MariaDB |
| Current language | Indonesian |
| Legacy reference | `D:\alvien\project\alumni-mendunia\alumni-mendunia` (read-only) |
| Target workspace | `D:\alvien\project\alumni-mendunia-migration` |
| Data status | Repository documentation states prototype/fixture data is fictitious; no production data was inspected |

## 2. Evidence model

The following labels are used in all design documents:

- **Observed** — directly present in routes, components, policy code, screenshots, or migration documentation.
- **Inferred** — a design conclusion supported by observed behavior but not validated with users or analytics.
- **Unknown** — not established by the repository and must not be invented.

Evidence strength is **strong** when current and legacy code or more than one artifact agree, **moderate** when only one implemented source exists, and **thin** when the conclusion is an unvalidated design inference.

## 3. Users and authorization

### 3.1 Petugas sekolah

**Observed, strong evidence**

- Views the dashboard for their own school.
- Reads, creates, and updates alumni records belonging to their school.
- Manages placement status transitions for those alumni.
- Reads, creates, updates, and deletes active-student records belonging to their school.
- Does not manage schools, Dinas users, monitoring, or global reports.

Primary need: enter and maintain complete records without losing work, and quickly identify records that require follow-up.

### 3.2 Admin Dinas

**Observed, strong evidence**

- Reads alumni and active-student data across schools.
- Manages school accounts and Dinas users.
- Accesses reports, monitoring, audit activity, and service-health information.
- The current frontend does not expose alumni or student write actions to this role.

Primary need: scan across schools, find anomalies or incomplete processes, administer access, and export or monitor trustworthy data.

### 3.3 Viewer Dinas

**Observed, strong evidence**

- Reads alumni and active-student data across schools.
- Accesses dashboard and reports.
- Has no mutation controls and no access to school management, user management, or monitoring.

Primary need: inspect and report without accidental mutation.

### 3.4 Authorization principle

The UI may hide or disable unavailable actions to reduce confusion, but the Laravel backend remains the authority. Permission design must never be treated as a security boundary.

## 4. Core journeys

### 4.1 Authentication and account recovery

**Observed, strong evidence**

1. A school user chooses the school login flow and supplies NPSN.
2. The application resolves the school account state.
3. The next step is password login, activation, or recovery depending on that state.
4. A Dinas user signs in with email and password and may use recovery/invitation flows.
5. Accounts requiring an initial password update are routed through a password-change gate.

The live login copy includes “PORTAL RESMI BIDANG SMK”. Whether this phrase is an approved institutional claim is **unknown** and needs owner confirmation.

### 4.2 Alumni registration and placement

**Observed, strong evidence**

1. Petugas sekolah records alumni identity and education data.
2. Placement data is saved as a related step.
3. If placement saving fails after the identity succeeds, the alumni identity remains saved and the user must be told what succeeded and what still needs action.
4. Placement status is progressed through explicit, guarded transitions.

Placement statuses found in source:

- `persiapan_berangkat`
- `aktif_bekerja`
- `selesai_kontrak`
- `batal_berangkat`

Transition rules found in source:

- Confirm departure only from preparation; a departure date is required.
- Cancel only from preparation.
- Complete a contract only from active employment; a completion date is required.
- Status history is retained.

No automatic active-student-to-alumni conversion is implemented.

### 4.3 Active-student administration

**Observed, strong evidence**

- Petugas sekolah creates, edits, and may delete active-student records for their school.
- Placement-training state `BELUM` clears country and departure-plan date.
- Placement-training state `SUDAH` requires both country and departure-plan date.
- KJP status and provider name are required on new writes.

### 4.4 Dinas oversight

**Observed, strong evidence**

- Inspect global dashboard and lists.
- Filter or search records.
- Manage school account status and Dinas users where authorized.
- Inspect reporting data, CSV export, request monitoring, audit activity, and service health.

## 5. Information architecture found in the product

### Authentication

- Login
- School activation
- School recovery
- Dinas recovery/invitation redemption
- Password update
- Success/error token outcomes

### Role-aware application

- Dashboard
- Alumni
  - list
  - registration
  - detail and editing
  - placement management and history
- Active students
  - list
  - registration
  - detail and editing
- Schools
- Dinas users
- Reports
- Monitoring
  - summary
  - audit activity
  - service health

The old `/dashboard/audit` route redirects into monitoring rather than representing a separate destination.

## 6. Existing design foundations worth preserving

**Observed, moderate-to-strong evidence**

- A restrained navy and teal identity already exists.
- Plus Jakarta Sans is used for headings and Inter for body/UI text.
- The “SMK Bisa Hebat” brand asset is present and used in the application shell.
- Navigation is role-aware.
- Current pages implement loading, error, empty, and access-denied branches, though their quality and consistency vary.
- Native tables and form controls provide a sound semantic starting point.
- The current stack already includes Radix primitives, React Hook Form, Zod, Lucide, and TanStack Table, allowing improvement without a new framework.

These are inputs, not constraints that prevent redesign.

## 7. Product principles proposed for approval

These are **design proposals**, not discovered business policy:

1. **Task clarity over decorative uniformity** — the interface should distinguish action, evidence, and context rather than place everything in an identical card.
2. **Attention before totals** — surface records and states requiring action before decorative summary metrics.
3. **Recognition over recall** — keep status meanings, filters, and allowed transitions visible at the point of work.
4. **Dense but legible over spacious but slow** — administrative work needs efficient scanning while retaining comfortable targets and readable type.
5. **Recovery over dead ends** — errors explain what was preserved, what failed, and the next safe action.

## 8. Success definition

### Measurable after implementation

- All role/permission and placement-transition tests continue to pass.
- Keyboard-only completion of login, record search/filter, alumni creation, placement transition, and account-management flows.
- Text and essential UI boundaries meet WCAG 2.2 AA contrast requirements.
- No horizontal page scroll at 320, 390, 768, 1024, and 1280 px; intentionally scrollable comparison tables are contained and labelled.
- Every data page has distinct loading, first-use empty, no-results, error, permission, and populated states.
- No fictitious metric or business statement is introduced by the interface.

### Unknown baselines

Task completion time, error rate, data volume, device distribution, repeated-task frequency, and satisfaction are **unknown**. Numeric improvement targets must be set only after baseline measurement or usability testing.

## 9. Open product questions

1. Which tasks happen daily, weekly, and only during reporting periods?
2. What are typical and maximum row counts per school and across DKI?
3. Which dashboard conditions genuinely require immediate follow-up?
4. Which columns are mandatory for mobile decisions by each role?
5. Is “PORTAL RESMI BIDANG SMK” approved institutional wording?
6. Should drafts survive session expiry, and if so for how long and where may they be stored?
7. Are there approved brand standards beyond the existing logo, navy, and teal?
8. Which exported report formats and column orders are operationally required beyond current CSV behavior?

