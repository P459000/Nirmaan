# Nirmaan One - Complete UI/UX Specification

## Purpose
Hackathon Demo Authentication
For the hackathon prototype, use the following demo account:

Username: nirmaan Password: nirmaan

The login screen must allow the user to select one of two workspaces:

Unified Beneficiary Tracker
Programme Management Portal
Successful login must route to:

Unified Tracker → /tracker/overview
Programme Portal → /portal/dashboard
This is intentionally a demo-o# Nirmaan One - Complete UI/UX Specification

## Purpose

Use this specification to build the complete frontend for the Nirmaan One hackathon application.

The implementation must closely follow the supplied reference image:

- Light white and pale-green visual language
- Clean, trustworthy, modern enterprise application
- Compact left navigation
- White content cards with subtle green-tinted borders
- Dark-green primary actions
- Large, readable metrics
- Generous spacing
- Minimal shadows
- Rounded corners
- Clear status chips
- Responsive desktop, tablet, and mobile layouts

Do not copy any registered logo, proprietary typeface, or exact brand asset from another organisation. Use the visual direction only: white space, dark evergreen actions, mint highlights, and accessible enterprise components.

---

# 1. Technology and Frontend Standards

## Required stack

- React.js with Vite
- React Router
- Material UI or Tailwind CSS
- Recharts for analytics
- Axios for API communication
- React Hook Form with Zod or Yup validation
- Lucide React for icons
- Day.js for dates

## Frontend quality standards

- Use reusable React components.
- Do not create separate hard-coded layouts for every page.
- Use design tokens for colours, spacing, typography, radius, and shadows.
- Meet WCAG 2.2 AA contrast where possible.
- Every input must have a visible label.
- Every actionable icon must have an accessible name.
- Every page must include loading, empty, error, and success states.
- Every table must support responsive behaviour.
- Never use colour as the only indicator of status.
- Use fictional beneficiary information only.

---

# 2. Design System

## Colour tokens

```css
:root {
  --color-page: #F5FAF7;
  --color-surface: #FFFFFF;
  --color-surface-soft: #F7FBF9;
  --color-green-950: #003B2F;
  --color-green-900: #004D3B;
  --color-green-800: #006548;
  --color-green-700: #007A55;
  --color-green-600: #009A6B;
  --color-green-500: #18B47F;
  --color-green-200: #BFE9D8;
  --color-green-100: #DDF4EA;
  --color-green-50: #EFF9F4;
  --color-text: #12251E;
  --color-text-secondary: #5F716A;
  --color-text-muted: #87958F;
  --color-border: #DFEAE5;
  --color-border-strong: #C9DBD2;
  --color-blue: #2374D8;
  --color-blue-soft: #EAF3FE;
  --color-violet: #6E4DD6;
  --color-violet-soft: #F0ECFF;
  --color-amber: #B7791F;
  --color-amber-soft: #FFF5DC;
  --color-red: #C53B3B;
  --color-red-soft: #FDECEC;
  --color-gray-soft: #F1F4F3;
}
```

## Colour usage

- Page background: `--color-page`
- Main cards and forms: `--color-surface`
- Primary button: `--color-green-800`
- Primary button hover: `--color-green-900`
- Selected navigation: `--color-green-100`
- Selected navigation text: `--color-green-900`
- Positive/completed: green
- In progress: blue
- Recommended/eligible: violet
- Attention/warning: amber
- Failed/critical: red
- Not started/disabled: grey

Do not use green for every element. Preserve white space and use colour only for hierarchy, state, and action.

## Typography

Use `Inter`, `Geist`, or the system sans-serif stack.

```css
font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
```

Suggested scale:

- Page title: 28px / 36px / 700
- Page subtitle: 14px / 22px / 400
- Section title: 18px / 26px / 700
- Card title: 14px / 20px / 700
- Body: 14px / 22px / 400
- Label: 12px / 18px / 600
- Caption: 11px / 16px / 400
- KPI value: 30px / 36px / 750

## Spacing

Use an 8px spacing system:

```text
4, 8, 12, 16, 24, 32, 40, 48
```

## Radius

- Small controls and chips: 8px
- Inputs and buttons: 10px
- Cards: 14px
- Large panels: 18px
- Avatar: circular or 14px rounded square

## Shadows

Use borders first and very subtle shadows only for dropdowns, dialogs, and elevated overlays.

```css
box-shadow: 0 6px 20px rgba(16, 62, 46, 0.07);
```

---

# 3. Application Shell

## Desktop layout

```text
Left Sidebar: 224px
Top Header: 64px
Content max width: 1440px
Page horizontal padding: 24px to 32px
Page vertical padding: 24px
```

## Sidebar

The sidebar remains white with a subtle right border.

### Header

- Nirmaan One original logo or text mark
- Subtitle: `People | Progress | Better Futures`

### Unified Tracker navigation

1. Overview
2. Beneficiaries
3. Journeys
4. Programmes
5. Recommendations
6. Attention
7. Integrations
8. Reports

### Programme Portal navigation

1. Dashboard
2. Beneficiaries
3. Programmes
4. Enrolments
5. Updates
6. Reports

### User area

At the bottom:

- User initials/avatar
- Display name
- Role or team
- Menu chevron

The selected navigation item uses a pale-green rounded rectangle, dark-green icon, and dark-green text.

## Top header

Include:

- Global beneficiary search
- Search keyboard hint such as `Ctrl K`
- Notifications icon with unread count
- Help icon
- User avatar

The search placeholder should be:

```text
Search by beneficiary name, ID, phone, or email
```

## Responsive shell

### Tablet

- Collapse sidebar to icons.
- Show tooltips on hover/focus.
- Keep essential actions visible.

### Mobile

- Replace sidebar with a drawer.
- Use a compact top app bar.
- Keep one clear primary action.
- Stack cards vertically.
- Convert wide tables to cards or horizontal scrolling.

---

# 4. Shared Components

Build these components before building pages:

```text
AppShell
Sidebar
TopHeader
PageHeader
Breadcrumbs
GlobalSearch
MetricCard
SectionCard
StatusChip
ProgrammeChip
ProgressBar
ProgressRing
BeneficiaryAvatar
BeneficiarySummary
DataTable
FilterBar
EmptyState
ErrorState
LoadingSkeleton
ConfirmationDialog
ToastNotification
StepIndicator
Timeline
JourneyStageCard
RecommendationCard
AlertCard
ChartCard
Drawer
Modal
Pagination
DateRangePicker
```

## Standard page header

Every page must support:

- Eyebrow or breadcrumb
- Page title
- Short page description
- One primary action
- Optional secondary actions

## Status chips

```text
COMPLETED      Green + check icon
IN_PROGRESS    Blue + progress icon
ELIGIBLE       Violet + sparkle/arrow icon
ENROLLED       Teal/green + user-check icon
ON_HOLD        Amber + pause icon
ATTENTION      Amber + warning icon
FAILED         Red + error icon
DROPPED_OUT    Red/neutral + exit icon
NOT_STARTED    Grey + circle icon
```

---

# 5. Complete Page Inventory

## Public and Authentication Pages

### UX-01 Login

Purpose: authenticate users.

Include:

- Nirmaan One brand
- Email
- Password
- Show/hide password
- Remember me
- Sign in
- Forgot password
- Demo-user selector for hackathon only

States:

- Submitting
- Invalid credentials
- Locked account
- Network error

### UX-02 Forgot Password

Include email input, submission confirmation, and return-to-login action.

### UX-03 Access Denied

Explain that the user lacks the required role. Include a safe return action.

### UX-04 Not Found

Use a simple 404 page with return-to-dashboard action.

---

# 6. Unified Tracker Pages

## UX-10 Overview Dashboard

This should visually match the top-left reference screen.

### Header

- Greeting
- Short impact message
- Current date
- Optional restrained impact statement
- Date-range filter
- Export action

### KPI cards

1. Total Beneficiaries
2. Currently Enrolled
3. Completed Programmes
4. Ready for Next Step
5. Need Attention

Each card includes:

- Label
- Value
- Icon
- Trend
- Comparison period
- Click-through behaviour

### Main visualisations

- Beneficiary Journey Funnel
- Beneficiaries by Programme donut
- Beneficiaries over time
- Completion rate
- Employment outcomes

### Operational sections

- Recent Activity
- Recommendations Awaiting Review
- Attention Summary
- Recent Integration Failures

### Empty state

If there is no data, explain how to register or import the first beneficiary.

---

## UX-11 Beneficiary Directory

Purpose: search and manage unified beneficiary records.

### Header actions

- Register Beneficiary
- Export filtered result

### Filters

- Search
- Programme
- Status
- Location
- Age range
- Last updated
- Needs attention
- Has recommendation

### Table columns

- Beneficiary
- Beneficiary ID
- Current Programme
- Current Status
- Progress
- Location
- Last Updated
- Attention indicator
- Actions

### Row actions

- View 360° profile
- Edit profile
- Enrol in programme
- Add note

### Bulk actions

- Export
- Assign coordinator
- Create review list

---

## UX-12 Beneficiary 360° Profile

This is the hero page and must closely match the top-right reference.

### Profile header

- Back to beneficiaries
- Avatar or initials
- Full name
- Verified badge when applicable
- Beneficiary ID
- Age or date of birth
- Location
- Masked phone
- Masked email
- Current status
- Actions menu

Do not display gender unless legitimately required by the solution.

### Tabs

1. Overview
2. Journey
3. Programmes
4. Milestones
5. Documents
6. Activity

### Actions menu

- Edit profile
- Enrol in programme
- Update progress
- Add milestone
- Add note
- Mark possible duplicate
- Archive, with confirmation

---

## UX-13 Beneficiary Overview Tab

Include:

- Personal details
- Contact details
- Education details
- Consent status
- Current programme
- Assigned coordinator
- Current recommendation
- Open alerts
- Latest activity

---

## UX-14 Beneficiary Journey Tab

### Journey strip

Display:

```text
School Adoption -> Skill Development -> Impact Hiring -> Employment
```

Each stage card contains:

- Programme icon
- Programme name
- Status
- Date range
- Progress
- Current milestone

### Programme timeline

Chronological timeline showing:

- Registration
- Enrolment
- Status changes
- Milestones
- Completion
- Eligibility decision
- Certificate
- Interview
- Placement
- Employment confirmation

### Right-side summary

- Current programme
- Course
- Start date
- Expected completion date
- Progress
- Next-step recommendation

---

## UX-15 Beneficiary Programmes Tab

Display all enrolments as cards or a table.

Fields:

- Programme
- Enrolment ID
- Enrolment date
- Status
- Completion percentage
- Coordinator
- Completion date
- Outcome
- View details

---

## UX-16 Beneficiary Milestones Tab

Include:

- Milestone name
- Programme
- Target date
- Completed date
- Status
- Evidence or notes
- Created by

Provide add, edit, and mark-complete actions.

---

## UX-17 Beneficiary Documents Tab

Use only if the hackathon scope includes documents.

Include:

- Document name
- Document type
- Programme
- Uploaded date
- Uploaded by
- Verification status
- View/download action

Supported mock types:

- Consent
- Certificate
- Resume
- Assessment evidence
- Offer letter

---

## UX-18 Beneficiary Activity Tab

Create an immutable-looking activity feed with:

- Action
- User or source system
- Programme
- Date/time
- Before and after values where relevant
- Correlation/event ID for integration updates

---

## UX-19 Journeys Dashboard

Purpose: inspect beneficiary movement across programmes.

Include:

- Funnel by programme
- Transition rate
- Drop-off rate
- Average time in programme
- Beneficiaries stalled at each stage
- Journey table
- Filters by programme, location, date, and coordinator

---

## UX-20 Student Progress Tracker

Include:

- Search and filter bar
- Beneficiary progress cards or table
- Programme
- Current status
- Current milestone
- Completion percentage
- Last updated
- Days in current status
- Expected next action
- Attention indicator

Support list and card views.

---

## UX-21 Recommendations Queue

Purpose: human review of next-programme recommendations.

Include:

- Pending reviews metric
- Recommendation card or table
- Beneficiary
- Current completed programme
- Recommended next programme
- Reason
- Rule matched
- Generated date
- Confidence category, not an opaque score
- Approve
- Reject
- Request more information

Approved recommendation must not automatically enrol the beneficiary unless the user explicitly confirms enrolment.

---

## UX-22 Recommendation Detail

Include:

- Beneficiary summary
- Recommendation
- Eligibility criteria
- Evidence for each criterion
- Missing criteria
- Programme history
- Decision notes
- Approve/reject actions
- Decision audit history

---

## UX-23 Attention Centre

Purpose: prioritise beneficiaries requiring intervention.

### Summary

- Total open alerts
- High severity
- Overdue
- No update for 30+ days
- Missing information

### Alert list

- Severity
- Alert type
- Beneficiary
- Programme
- Message
- Created date
- Assigned user
- Status
- Resolve action

### Alert detail drawer

- Full context
- Related beneficiary
- Programme history
- Suggested action
- Assign to coordinator
- Add note
- Resolve/dismiss

---

## UX-24 Unified Programmes Page

Display programme cards matching the bottom-middle reference.

Each card contains:

- Programme icon
- Name
- Description
- Total beneficiaries
- Enrolled
- In progress
- Completed
- View programme action

---

## UX-25 Unified Programme Detail

Include:

- Programme summary
- Beneficiaries by status
- Completion trend
- Current cohorts
- Programme milestones
- Recent updates
- Needs-attention list
- Outcomes

---

## UX-26 Reports and Impact Analytics

This should visually match the bottom-right reference.

Include:

- Date-range filter
- Programme filter
- Location filter
- Export action

KPI cards:

- Total beneficiaries
- Programme completions
- Employment placements
- Completion rate

Charts:

- Beneficiaries over time
- Programme outcomes donut
- Programme comparison
- Status distribution
- Transition funnel
- Employment trend

Reports:

- Beneficiary report
- Programme performance report
- Journey transition report
- Attention and overdue report
- Recommendation decision report
- Integration processing report

---

# 7. Programme Management Portal Pages

## UX-30 Programme Portal Dashboard

Include:

- Registered beneficiaries
- New registrations
- Active enrolments
- Completed programmes
- Updates due
- Recent operator activity
- Quick actions

Quick actions:

- Register beneficiary
- Create enrolment
- Update status
- Record milestone

---

## UX-31 Register Beneficiary Wizard

This should visually match the bottom-left reference.

### Step 1: Personal Details

- Full name
- Date of birth
- Preferred language
- Optional fields only when justified

### Step 2: Contact Information

- Phone
- Email
- Address
- State
- District
- City
- Preferred contact method

### Step 3: Education Details

- Current education level
- Institution
- Course/grade
- Completion year
- Employment status if relevant

### Step 4: Programme Selection

- Programme
- Cohort
- Start date
- Coordinator
- Eligibility notes

### Step 5: Review and Submit

- Summary of all data
- Consent confirmation
- Possible duplicate warning
- Edit section links
- Submit

### UX rules

- Save draft
- Back and next navigation
- Inline validation
- Step progress indicator
- Confirmation page with generated Beneficiary ID

---

## UX-32 Registration Success

Show:

- Success confirmation
- Generated Beneficiary ID
- Selected programme
- Create enrolment
- View beneficiary
- Register another

---

## UX-33 Duplicate Warning

When name/contact information resembles an existing record, show:

- Potential matches
- Match evidence
- View existing record
- Confirm same person
- Continue as new with reason

Do not automatically merge records.

---

## UX-34 Portal Beneficiary Directory

Programme Portal version of the directory with operational actions:

- View
- Edit
- Enrol
- Update status
- Add milestone

---

## UX-35 Portal Beneficiary Detail

Simpler source-system profile showing:

- Registration data
- Source programme enrolments
- Current status
- Milestones
- Update status action
- Webhook delivery status

---

## UX-36 Programme Directory

Follow the bottom-middle reference.

Cards:

- School Adoption
- Skill Development
- Impact Hiring

Each card shows:

- Description
- Total beneficiaries
- Enrolled/in pipeline
- Completed/placed
- Manage action

---

## UX-37 Programme Detail

Include:

- Programme summary
- Status distribution
- Current cohort
- Beneficiary list
- Milestone templates
- Recent updates
- Register or enrol beneficiary

---

## UX-38 Create Enrolment

Fields:

- Beneficiary search
- Programme
- Cohort
- Enrolment date
- Coordinator
- Initial status
- Notes

Include duplicate-active-enrolment validation.

---

## UX-39 Enrolment Detail

Include:

- Beneficiary summary
- Programme
- Status
- Progress
- Current milestone
- Coordinator
- Timeline
- Update actions

---

## UX-40 Update Programme Status

Use a focused side drawer or dialog.

Fields:

- Current status
- New status
- Completion percentage
- Milestone
- Effective date
- Notes
- Evidence

Show a preview:

```text
Saving this change will create a lifecycle event and notify the Unified Tracker.
```

Actions:

- Cancel
- Save as draft
- Save and send update

---

## UX-41 Record Milestone

Fields:

- Programme
- Milestone
- Date achieved
- Status
- Notes
- Evidence upload

---

## UX-42 Programme Completion

Include:

- Completion date
- Final outcome
- Certificate issued
- Certificate reference
- Notes
- Confirm completion

Clearly explain that completion may produce a next-programme recommendation.

---

## UX-43 Impact Hiring Outcome

Fields:

- Profile created
- Interview scheduled/completed
- Employer/partner
- Offer status
- Placement status
- Employment start date
- Employment confirmation

Use fictional organisation names in demos.

---

## UX-44 Portal Updates History

Show all source-system updates:

- Update type
- Beneficiary
- Programme
- Previous value
- New value
- Operator
- Time
- Webhook status

---

# 8. Integration and Administration Pages

## UX-50 Integration Monitor

Include KPI cards:

- Processed today
- Success rate
- Failed
- Retrying
- Duplicates ignored
- Average processing time

Event table:

- Event ID
- Event type
- Source system
- Beneficiary ID
- Programme
- Received time
- Status
- Attempts
- Actions

Filters:

- Status
- Event type
- Source
- Date range
- Beneficiary ID

---

## UX-51 Integration Event Detail

Use a drawer or page with:

- Event metadata
- Sanitised payload
- Validation result
- API fetch result
- Processing steps
- Error details
- Retry history
- Correlation ID

Actions:

- Retry failed event
- Mark investigated
- Copy correlation ID

Never expose webhook secrets.

---

## UX-52 Reconciliation

Include:

- Run reconciliation
- Last run
- Records checked
- Matches
- Mismatches
- Missing in tracker
- Missing in source

Mismatch table:

- Beneficiary
- Field/entity
- Source value
- Tracker value
- Recommended resolution
- Resolve action

---

## UX-53 Partner/System Configuration

For hackathon administration:

- System name
- Environment
- Base URL
- Authentication type
- Webhook URL
- Enabled event types
- Connection status
- Last successful call

Secrets must never be displayed after saving.

---

## UX-54 User Management

Include:

- Name
- Email
- Role
- Status
- Last sign-in
- Programme access
- Edit/deactivate

Roles:

- Admin
- Programme Operator
- Data Steward
- Tracker Viewer

---

## UX-55 Audit Log

Filters:

- User
- Action
- Entity type
- Date
- Programme

Columns:

- Date/time
- User or source system
- Action
- Entity
- Before/after summary
- Correlation ID

---

# 9. Notifications and Secondary UX

## UX-60 Notifications Centre

Categories:

- Recommendations
- Attention alerts
- Programme updates
- Integration failures
- Assignments

Support:

- Mark read
- Mark all read
- Open related record

## UX-61 User Profile and Preferences

Include:

- User details
- Role
- Notification preferences
- Default programme
- Date and time preferences

## UX-62 Help and Demo Guide

For the hackathon, include:

- What each portal represents
- Demo workflow
- Explanation of webhooks and APIs
- Fictional-data notice

---

# 10. Required System States

Every data page must include the following.

## Loading

Use skeletons matching the final layout. Avoid full-page spinners where possible.

## Empty

Explain:

- What is empty
- Why the user may see it
- What the user can do next

## Error

Include:

- Clear message
- Retry action
- Safe navigation option
- Correlation ID where useful

## Success

Use compact toast notifications and preserve the user's context.

## Confirmation

Require confirmation for:

- Archive beneficiary
- Reject recommendation
- Resolve/dismiss alert
- Retry integration event
- Complete programme
- Deactivate user

---

# 11. Responsive Behaviour

## Desktop, 1280px and above

- Full sidebar
- Multi-column dashboard
- Tables
- Detail page with main content and right summary rail

## Tablet, 768px to 1279px

- Collapsed sidebar
- Two-column metrics
- Right summary moves below main content
- Tables allow horizontal scrolling

## Mobile, below 768px

- Navigation drawer
- Single-column cards
- Sticky bottom action area for forms
- Beneficiary table becomes card list
- Journey cards stack vertically
- Charts resize without clipped labels
- Dialogs become full-screen sheets

---

# 12. User Experience Rules

1. The Beneficiary 360° page is the central experience.
2. The Programme Portal must optimise fast data entry.
3. The Unified Tracker must optimise understanding and decisions.
4. Keep one primary action per page.
5. Place filters above the data they control.
6. Preserve filter state when returning from detail pages.
7. Mask phone and email by default when the full value is unnecessary.
8. Show where data originated: Programme Portal, webhook, API, or manual update.
9. Do not silently merge possible duplicates.
10. Recommendations require human review.
11. Explain why a recommendation or alert exists.
12. Display webhook and sync status only to operational users.
13. Keep charts secondary to clear numbers and labels.
14. Do not invent metrics that the backend does not provide.
15. Use realistic but fictional demo data.

---

# 13. React Route Map

```text
/login
/forgot-password
/forbidden

/tracker/overview
/tracker/beneficiaries
/tracker/beneficiaries/:beneficiaryId
/tracker/beneficiaries/:beneficiaryId/journey
/tracker/beneficiaries/:beneficiaryId/programmes
/tracker/beneficiaries/:beneficiaryId/milestones
/tracker/beneficiaries/:beneficiaryId/documents
/tracker/beneficiaries/:beneficiaryId/activity
/tracker/journeys
/tracker/progress
/tracker/recommendations
/tracker/recommendations/:recommendationId
/tracker/attention
/tracker/programmes
/tracker/programmes/:programCode
/tracker/reports

/portal/dashboard
/portal/beneficiaries
/portal/beneficiaries/register
/portal/beneficiaries/:beneficiaryId
/portal/programmes
/portal/programmes/:programCode
/portal/enrollments
/portal/enrollments/new
/portal/enrollments/:enrollmentId
/portal/enrollments/:enrollmentId/update-status
/portal/enrollments/:enrollmentId/milestones/new
/portal/updates

/admin/integrations
/admin/integrations/events
/admin/integrations/events/:eventId
/admin/reconciliation
/admin/systems
/admin/users
/admin/audit

/notifications
/profile
/help
```

---

# 14. Suggested React Folder Structure

```text
src/
├── app/
│   ├── router.jsx
│   ├── providers.jsx
│   └── theme.js
├── assets/
├── components/
│   ├── charts/
│   ├── data-display/
│   ├── feedback/
│   ├── forms/
│   ├── layout/
│   └── navigation/
├── features/
│   ├── alerts/
│   ├── auth/
│   ├── beneficiaries/
│   ├── dashboard/
│   ├── enrollments/
│   ├── integrations/
│   ├── journeys/
│   ├── programmes/
│   ├── recommendations/
│   ├── reports/
│   └── users/
├── hooks/
├── layouts/
│   ├── TrackerLayout.jsx
│   ├── ProgrammePortalLayout.jsx
│   └── AuthLayout.jsx
├── pages/
├── services/
│   ├── apiClient.js
│   └── endpoints.js
├── styles/
│   ├── tokens.css
│   └── globals.css
├── utils/
└── main.jsx
```

---

# 15. Implementation Order

## UI Phase A: Foundation

1. Add fonts and design tokens.
2. Create application theme.
3. Create AppShell, Sidebar, and TopHeader.
4. Create shared buttons, inputs, cards, chips, tables, dialogs, and states.
5. Create responsive breakpoints.

## UI Phase B: Unified Tracker Core

1. Overview dashboard
2. Beneficiary directory
3. Beneficiary 360° shell
4. Journey tab
5. Programmes tab
6. Milestones tab
7. Activity tab
8. Progress tracker

## UI Phase C: Decision and Monitoring

1. Recommendations queue
2. Recommendation detail
3. Attention Centre
4. Reports
5. Integration Monitor
6. Event detail
7. Reconciliation

## UI Phase D: Programme Portal

1. Portal dashboard
2. Registration wizard
3. Beneficiary directory/detail
4. Programme directory/detail
5. Create enrolment
6. Enrolment detail
7. Update status
8. Milestone and completion flows
9. Updates history

## UI Phase E: Administration and Quality

1. Authentication pages
2. User management
3. Audit log
4. Notifications
5. Help/demo guide
6. Loading, empty, error, and permission states
7. Accessibility testing
8. Responsive testing
9. Visual consistency review

---

# 16. Copilot Implementation Instructions

When implementing this specification:

1. Work on one UI phase at a time.
2. Inspect existing React files before changing code.
3. Do not replace working backend logic.
4. Create shared components before duplicating UI.
5. Use the exact design tokens from this document unless a technical limitation requires a documented change.
6. Implement desktop, tablet, and mobile behaviour for each page.
7. Use mock data only until the relevant API is available.
8. Clearly label mock data and replace it with API calls when endpoints exist.
9. Run the frontend after each significant change.
10. Fix compilation, console, accessibility, and responsive-layout errors before moving forward.
11. Do not claim a page is complete until navigation, interaction, loading, empty, error, and responsive states are tested.
12. After completing a page, report:
    - Files created or changed
    - Components reused
    - Route added
    - API used or mock-data dependency
    - Tests completed
    - Remaining limitations
13. Stop after the current requested page or UI phase and wait for the instruction: `Go to the next UI phase`.

---

# 17. Final UI Acceptance Criteria

The UI is complete when:

- The visual style consistently follows the white and green reference direction.
- Both portals have distinct but related navigation.
- All listed routes render valid pages.
- Beneficiary registration works as a multi-step flow.
- Beneficiary 360° shows a complete cross-programme journey.
- Dashboard metrics and charts use API-backed or explicitly labelled mock data.
- Recommendations explain their reasons and require review.
- Alerts can be filtered and resolved.
- Integration events can be inspected and retried by authorised users.
- Every core page supports loading, empty, error, and success states.
- Keyboard navigation and focus styling work.
- Mobile layouts remain usable at 320px width.
- No real beneficiary data, secret, copied logo, or proprietary brand asset is embedded.

nly authentication mechanism. Keep the implementation isolated so it can later be replaced by production authentication such as Microsoft Entra ID.

Both portals must share the same Nirmaan design system and authentication experience while maintaining separate navigation and application layouts.
Use this specification to build the complete frontend for the Nirmaan One hackathon application.

The implementation must closely follow the supplied reference image:

- Light white and pale-green visual language
- Clean, trustworthy, modern enterprise application
- Compact left navigation
- White content cards with subtle green-tinted borders
- Dark-green primary actions
- Large, readable metrics
- Generous spacing
- Minimal shadows
- Rounded corners
- Clear status chips
- Responsive desktop, tablet, and mobile layouts

Do not copy any registered logo, proprietary typeface, or exact brand asset from another organisation. Use the visual direction only: white space, dark evergreen actions, mint highlights, and accessible enterprise components.

---

# 1. Technology and Frontend Standards

## Required stack

- React.js with Vite
- React Router
- Material UI or Tailwind CSS
- Recharts for analytics
- Axios for API communication
- React Hook Form with Zod or Yup validation
- Lucide React for icons
- Day.js for dates

## Frontend quality standards

- Use reusable React components.
- Do not create separate hard-coded layouts for every page.
- Use design tokens for colours, spacing, typography, radius, and shadows.
- Meet WCAG 2.2 AA contrast where possible.
- Every input must have a visible label.
- Every actionable icon must have an accessible name.
- Every page must include loading, empty, error, and success states.
- Every table must support responsive behaviour.
- Never use colour as the only indicator of status.
- Use fictional beneficiary information only.

---

# 2. Design System

## Colour tokens

```css
:root {
  --color-page: #F5FAF7;
  --color-surface: #FFFFFF;
  --color-surface-soft: #F7FBF9;
  --color-green-950: #003B2F;
  --color-green-900: #004D3B;
  --color-green-800: #006548;
  --color-green-700: #007A55;
  --color-green-600: #009A6B;
  --color-green-500: #18B47F;
  --color-green-200: #BFE9D8;
  --color-green-100: #DDF4EA;
  --color-green-50: #EFF9F4;
  --color-text: #12251E;
  --color-text-secondary: #5F716A;
  --color-text-muted: #87958F;
  --color-border: #DFEAE5;
  --color-border-strong: #C9DBD2;
  --color-blue: #2374D8;
  --color-blue-soft: #EAF3FE;
  --color-violet: #6E4DD6;
  --color-violet-soft: #F0ECFF;
  --color-amber: #B7791F;
  --color-amber-soft: #FFF5DC;
  --color-red: #C53B3B;
  --color-red-soft: #FDECEC;
  --color-gray-soft: #F1F4F3;
}
```

## Colour usage

- Page background: `--color-page`
- Main cards and forms: `--color-surface`
- Primary button: `--color-green-800`
- Primary button hover: `--color-green-900`
- Selected navigation: `--color-green-100`
- Selected navigation text: `--color-green-900`
- Positive/completed: green
- In progress: blue
- Recommended/eligible: violet
- Attention/warning: amber
- Failed/critical: red
- Not started/disabled: grey

Do not use green for every element. Preserve white space and use colour only for hierarchy, state, and action.

## Typography

Use `Inter`, `Geist`, or the system sans-serif stack.

```css
font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
```

Suggested scale:

- Page title: 28px / 36px / 700
- Page subtitle: 14px / 22px / 400
- Section title: 18px / 26px / 700
- Card title: 14px / 20px / 700
- Body: 14px / 22px / 400
- Label: 12px / 18px / 600
- Caption: 11px / 16px / 400
- KPI value: 30px / 36px / 750

## Spacing

Use an 8px spacing system:

```text
4, 8, 12, 16, 24, 32, 40, 48
```

## Radius

- Small controls and chips: 8px
- Inputs and buttons: 10px
- Cards: 14px
- Large panels: 18px
- Avatar: circular or 14px rounded square

## Shadows

Use borders first and very subtle shadows only for dropdowns, dialogs, and elevated overlays.

```css
box-shadow: 0 6px 20px rgba(16, 62, 46, 0.07);
```

---

# 3. Application Shell

## Desktop layout

```text
Left Sidebar: 224px
Top Header: 64px
Content max width: 1440px
Page horizontal padding: 24px to 32px
Page vertical padding: 24px
```

## Sidebar

The sidebar remains white with a subtle right border.

### Header

- Nirmaan One original logo or text mark
- Subtitle: `People | Progress | Better Futures`

### Unified Tracker navigation

1. Overview
2. Beneficiaries
3. Journeys
4. Programmes
5. Recommendations
6. Attention
7. Integrations
8. Reports

### Programme Portal navigation

1. Dashboard
2. Beneficiaries
3. Programmes
4. Enrolments
5. Updates
6. Reports

### User area

At the bottom:

- User initials/avatar
- Display name
- Role or team
- Menu chevron

The selected navigation item uses a pale-green rounded rectangle, dark-green icon, and dark-green text.

## Top header

Include:

- Global beneficiary search
- Search keyboard hint such as `Ctrl K`
- Notifications icon with unread count
- Help icon
- User avatar

The search placeholder should be:

```text
Search by beneficiary name, ID, phone, or email
```

## Responsive shell

### Tablet

- Collapse sidebar to icons.
- Show tooltips on hover/focus.
- Keep essential actions visible.

### Mobile

- Replace sidebar with a drawer.
- Use a compact top app bar.
- Keep one clear primary action.
- Stack cards vertically.
- Convert wide tables to cards or horizontal scrolling.

---

# 4. Shared Components

Build these components before building pages:

```text
AppShell
Sidebar
TopHeader
PageHeader
Breadcrumbs
GlobalSearch
MetricCard
SectionCard
StatusChip
ProgrammeChip
ProgressBar
ProgressRing
BeneficiaryAvatar
BeneficiarySummary
DataTable
FilterBar
EmptyState
ErrorState
LoadingSkeleton
ConfirmationDialog
ToastNotification
StepIndicator
Timeline
JourneyStageCard
RecommendationCard
AlertCard
ChartCard
Drawer
Modal
Pagination
DateRangePicker
```

## Standard page header

Every page must support:

- Eyebrow or breadcrumb
- Page title
- Short page description
- One primary action
- Optional secondary actions

## Status chips

```text
COMPLETED      Green + check icon
IN_PROGRESS    Blue + progress icon
ELIGIBLE       Violet + sparkle/arrow icon
ENROLLED       Teal/green + user-check icon
ON_HOLD        Amber + pause icon
ATTENTION      Amber + warning icon
FAILED         Red + error icon
DROPPED_OUT    Red/neutral + exit icon
NOT_STARTED    Grey + circle icon
```

---

# 5. Complete Page Inventory

## Public and Authentication Pages

### UX-01 Login

Purpose: authenticate users.

Include:

- Nirmaan One brand
- Email
- Password
- Show/hide password
- Remember me
- Sign in
- Forgot password
- Demo-user selector for hackathon only

States:

- Submitting
- Invalid credentials
- Locked account
- Network error

### UX-02 Forgot Password

Include email input, submission confirmation, and return-to-login action.

### UX-03 Access Denied

Explain that the user lacks the required role. Include a safe return action.

### UX-04 Not Found

Use a simple 404 page with return-to-dashboard action.

---

# 6. Unified Tracker Pages

## UX-10 Overview Dashboard

This should visually match the top-left reference screen.

### Header

- Greeting
- Short impact message
- Current date
- Optional restrained impact statement
- Date-range filter
- Export action

### KPI cards

1. Total Beneficiaries
2. Currently Enrolled
3. Completed Programmes
4. Ready for Next Step
5. Need Attention

Each card includes:

- Label
- Value
- Icon
- Trend
- Comparison period
- Click-through behaviour

### Main visualisations

- Beneficiary Journey Funnel
- Beneficiaries by Programme donut
- Beneficiaries over time
- Completion rate
- Employment outcomes

### Operational sections

- Recent Activity
- Recommendations Awaiting Review
- Attention Summary
- Recent Integration Failures

### Empty state

If there is no data, explain how to register or import the first beneficiary.

---

## UX-11 Beneficiary Directory

Purpose: search and manage unified beneficiary records.

### Header actions

- Register Beneficiary
- Export filtered result

### Filters

- Search
- Programme
- Status
- Location
- Age range
- Last updated
- Needs attention
- Has recommendation

### Table columns

- Beneficiary
- Beneficiary ID
- Current Programme
- Current Status
- Progress
- Location
- Last Updated
- Attention indicator
- Actions

### Row actions

- View 360° profile
- Edit profile
- Enrol in programme
- Add note

### Bulk actions

- Export
- Assign coordinator
- Create review list

---

## UX-12 Beneficiary 360° Profile

This is the hero page and must closely match the top-right reference.

### Profile header

- Back to beneficiaries
- Avatar or initials
- Full name
- Verified badge when applicable
- Beneficiary ID
- Age or date of birth
- Location
- Masked phone
- Masked email
- Current status
- Actions menu

Do not display gender unless legitimately required by the solution.

### Tabs

1. Overview
2. Journey
3. Programmes
4. Milestones
5. Documents
6. Activity

### Actions menu

- Edit profile
- Enrol in programme
- Update progress
- Add milestone
- Add note
- Mark possible duplicate
- Archive, with confirmation

---

## UX-13 Beneficiary Overview Tab

Include:

- Personal details
- Contact details
- Education details
- Consent status
- Current programme
- Assigned coordinator
- Current recommendation
- Open alerts
- Latest activity

---

## UX-14 Beneficiary Journey Tab

### Journey strip

Display:

```text
School Adoption -> Skill Development -> Impact Hiring -> Employment
```

Each stage card contains:

- Programme icon
- Programme name
- Status
- Date range
- Progress
- Current milestone

### Programme timeline

Chronological timeline showing:

- Registration
- Enrolment
- Status changes
- Milestones
- Completion
- Eligibility decision
- Certificate
- Interview
- Placement
- Employment confirmation

### Right-side summary

- Current programme
- Course
- Start date
- Expected completion date
- Progress
- Next-step recommendation

---

## UX-15 Beneficiary Programmes Tab

Display all enrolments as cards or a table.

Fields:

- Programme
- Enrolment ID
- Enrolment date
- Status
- Completion percentage
- Coordinator
- Completion date
- Outcome
- View details

---

## UX-16 Beneficiary Milestones Tab

Include:

- Milestone name
- Programme
- Target date
- Completed date
- Status
- Evidence or notes
- Created by

Provide add, edit, and mark-complete actions.

---

## UX-17 Beneficiary Documents Tab

Use only if the hackathon scope includes documents.

Include:

- Document name
- Document type
- Programme
- Uploaded date
- Uploaded by
- Verification status
- View/download action

Supported mock types:

- Consent
- Certificate
- Resume
- Assessment evidence
- Offer letter

---

## UX-18 Beneficiary Activity Tab

Create an immutable-looking activity feed with:

- Action
- User or source system
- Programme
- Date/time
- Before and after values where relevant
- Correlation/event ID for integration updates

---

## UX-19 Journeys Dashboard

Purpose: inspect beneficiary movement across programmes.

Include:

- Funnel by programme
- Transition rate
- Drop-off rate
- Average time in programme
- Beneficiaries stalled at each stage
- Journey table
- Filters by programme, location, date, and coordinator

---

## UX-20 Student Progress Tracker

Include:

- Search and filter bar
- Beneficiary progress cards or table
- Programme
- Current status
- Current milestone
- Completion percentage
- Last updated
- Days in current status
- Expected next action
- Attention indicator

Support list and card views.

---

## UX-21 Recommendations Queue

Purpose: human review of next-programme recommendations.

Include:

- Pending reviews metric
- Recommendation card or table
- Beneficiary
- Current completed programme
- Recommended next programme
- Reason
- Rule matched
- Generated date
- Confidence category, not an opaque score
- Approve
- Reject
- Request more information

Approved recommendation must not automatically enrol the beneficiary unless the user explicitly confirms enrolment.

---

## UX-22 Recommendation Detail

Include:

- Beneficiary summary
- Recommendation
- Eligibility criteria
- Evidence for each criterion
- Missing criteria
- Programme history
- Decision notes
- Approve/reject actions
- Decision audit history

---

## UX-23 Attention Centre

Purpose: prioritise beneficiaries requiring intervention.

### Summary

- Total open alerts
- High severity
- Overdue
- No update for 30+ days
- Missing information

### Alert list

- Severity
- Alert type
- Beneficiary
- Programme
- Message
- Created date
- Assigned user
- Status
- Resolve action

### Alert detail drawer

- Full context
- Related beneficiary
- Programme history
- Suggested action
- Assign to coordinator
- Add note
- Resolve/dismiss

---

## UX-24 Unified Programmes Page

Display programme cards matching the bottom-middle reference.

Each card contains:

- Programme icon
- Name
- Description
- Total beneficiaries
- Enrolled
- In progress
- Completed
- View programme action

---

## UX-25 Unified Programme Detail

Include:

- Programme summary
- Beneficiaries by status
- Completion trend
- Current cohorts
- Programme milestones
- Recent updates
- Needs-attention list
- Outcomes

---

## UX-26 Reports and Impact Analytics

This should visually match the bottom-right reference.

Include:

- Date-range filter
- Programme filter
- Location filter
- Export action

KPI cards:

- Total beneficiaries
- Programme completions
- Employment placements
- Completion rate

Charts:

- Beneficiaries over time
- Programme outcomes donut
- Programme comparison
- Status distribution
- Transition funnel
- Employment trend

Reports:

- Beneficiary report
- Programme performance report
- Journey transition report
- Attention and overdue report
- Recommendation decision report
- Integration processing report

---

# 7. Programme Management Portal Pages

## UX-30 Programme Portal Dashboard

Include:

- Registered beneficiaries
- New registrations
- Active enrolments
- Completed programmes
- Updates due
- Recent operator activity
- Quick actions

Quick actions:

- Register beneficiary
- Create enrolment
- Update status
- Record milestone

---

## UX-31 Register Beneficiary Wizard

This should visually match the bottom-left reference.

### Step 1: Personal Details

- Full name
- Date of birth
- Preferred language
- Optional fields only when justified

### Step 2: Contact Information

- Phone
- Email
- Address
- State
- District
- City
- Preferred contact method

### Step 3: Education Details

- Current education level
- Institution
- Course/grade
- Completion year
- Employment status if relevant

### Step 4: Programme Selection

- Programme
- Cohort
- Start date
- Coordinator
- Eligibility notes

### Step 5: Review and Submit

- Summary of all data
- Consent confirmation
- Possible duplicate warning
- Edit section links
- Submit

### UX rules

- Save draft
- Back and next navigation
- Inline validation
- Step progress indicator
- Confirmation page with generated Beneficiary ID

---

## UX-32 Registration Success

Show:

- Success confirmation
- Generated Beneficiary ID
- Selected programme
- Create enrolment
- View beneficiary
- Register another

---

## UX-33 Duplicate Warning

When name/contact information resembles an existing record, show:

- Potential matches
- Match evidence
- View existing record
- Confirm same person
- Continue as new with reason

Do not automatically merge records.

---

## UX-34 Portal Beneficiary Directory

Programme Portal version of the directory with operational actions:

- View
- Edit
- Enrol
- Update status
- Add milestone

---

## UX-35 Portal Beneficiary Detail

Simpler source-system profile showing:

- Registration data
- Source programme enrolments
- Current status
- Milestones
- Update status action
- Webhook delivery status

---

## UX-36 Programme Directory

Follow the bottom-middle reference.

Cards:

- School Adoption
- Skill Development
- Impact Hiring

Each card shows:

- Description
- Total beneficiaries
- Enrolled/in pipeline
- Completed/placed
- Manage action

---

## UX-37 Programme Detail

Include:

- Programme summary
- Status distribution
- Current cohort
- Beneficiary list
- Milestone templates
- Recent updates
- Register or enrol beneficiary

---

## UX-38 Create Enrolment

Fields:

- Beneficiary search
- Programme
- Cohort
- Enrolment date
- Coordinator
- Initial status
- Notes

Include duplicate-active-enrolment validation.

---

## UX-39 Enrolment Detail

Include:

- Beneficiary summary
- Programme
- Status
- Progress
- Current milestone
- Coordinator
- Timeline
- Update actions

---

## UX-40 Update Programme Status

Use a focused side drawer or dialog.

Fields:

- Current status
- New status
- Completion percentage
- Milestone
- Effective date
- Notes
- Evidence

Show a preview:

```text
Saving this change will create a lifecycle event and notify the Unified Tracker.
```

Actions:

- Cancel
- Save as draft
- Save and send update

---

## UX-41 Record Milestone

Fields:

- Programme
- Milestone
- Date achieved
- Status
- Notes
- Evidence upload

---

## UX-42 Programme Completion

Include:

- Completion date
- Final outcome
- Certificate issued
- Certificate reference
- Notes
- Confirm completion

Clearly explain that completion may produce a next-programme recommendation.

---

## UX-43 Impact Hiring Outcome

Fields:

- Profile created
- Interview scheduled/completed
- Employer/partner
- Offer status
- Placement status
- Employment start date
- Employment confirmation

Use fictional organisation names in demos.

---

## UX-44 Portal Updates History

Show all source-system updates:

- Update type
- Beneficiary
- Programme
- Previous value
- New value
- Operator
- Time
- Webhook status

---

# 8. Integration and Administration Pages

## UX-50 Integration Monitor

Include KPI cards:

- Processed today
- Success rate
- Failed
- Retrying
- Duplicates ignored
- Average processing time

Event table:

- Event ID
- Event type
- Source system
- Beneficiary ID
- Programme
- Received time
- Status
- Attempts
- Actions

Filters:

- Status
- Event type
- Source
- Date range
- Beneficiary ID

---

## UX-51 Integration Event Detail

Use a drawer or page with:

- Event metadata
- Sanitised payload
- Validation result
- API fetch result
- Processing steps
- Error details
- Retry history
- Correlation ID

Actions:

- Retry failed event
- Mark investigated
- Copy correlation ID

Never expose webhook secrets.

---

## UX-52 Reconciliation

Include:

- Run reconciliation
- Last run
- Records checked
- Matches
- Mismatches
- Missing in tracker
- Missing in source

Mismatch table:

- Beneficiary
- Field/entity
- Source value
- Tracker value
- Recommended resolution
- Resolve action

---

## UX-53 Partner/System Configuration

For hackathon administration:

- System name
- Environment
- Base URL
- Authentication type
- Webhook URL
- Enabled event types
- Connection status
- Last successful call

Secrets must never be displayed after saving.

---

## UX-54 User Management

Include:

- Name
- Email
- Role
- Status
- Last sign-in
- Programme access
- Edit/deactivate

Roles:

- Admin
- Programme Operator
- Data Steward
- Tracker Viewer

---

## UX-55 Audit Log

Filters:

- User
- Action
- Entity type
- Date
- Programme

Columns:

- Date/time
- User or source system
- Action
- Entity
- Before/after summary
- Correlation ID

---

# 9. Notifications and Secondary UX

## UX-60 Notifications Centre

Categories:

- Recommendations
- Attention alerts
- Programme updates
- Integration failures
- Assignments

Support:

- Mark read
- Mark all read
- Open related record

## UX-61 User Profile and Preferences

Include:

- User details
- Role
- Notification preferences
- Default programme
- Date and time preferences

## UX-62 Help and Demo Guide

For the hackathon, include:

- What each portal represents
- Demo workflow
- Explanation of webhooks and APIs
- Fictional-data notice

---

# 10. Required System States

Every data page must include the following.

## Loading

Use skeletons matching the final layout. Avoid full-page spinners where possible.

## Empty

Explain:

- What is empty
- Why the user may see it
- What the user can do next

## Error

Include:

- Clear message
- Retry action
- Safe navigation option
- Correlation ID where useful

## Success

Use compact toast notifications and preserve the user's context.

## Confirmation

Require confirmation for:

- Archive beneficiary
- Reject recommendation
- Resolve/dismiss alert
- Retry integration event
- Complete programme
- Deactivate user

---

# 11. Responsive Behaviour

## Desktop, 1280px and above

- Full sidebar
- Multi-column dashboard
- Tables
- Detail page with main content and right summary rail

## Tablet, 768px to 1279px

- Collapsed sidebar
- Two-column metrics
- Right summary moves below main content
- Tables allow horizontal scrolling

## Mobile, below 768px

- Navigation drawer
- Single-column cards
- Sticky bottom action area for forms
- Beneficiary table becomes card list
- Journey cards stack vertically
- Charts resize without clipped labels
- Dialogs become full-screen sheets

---

# 12. User Experience Rules

1. The Beneficiary 360° page is the central experience.
2. The Programme Portal must optimise fast data entry.
3. The Unified Tracker must optimise understanding and decisions.
4. Keep one primary action per page.
5. Place filters above the data they control.
6. Preserve filter state when returning from detail pages.
7. Mask phone and email by default when the full value is unnecessary.
8. Show where data originated: Programme Portal, webhook, API, or manual update.
9. Do not silently merge possible duplicates.
10. Recommendations require human review.
11. Explain why a recommendation or alert exists.
12. Display webhook and sync status only to operational users.
13. Keep charts secondary to clear numbers and labels.
14. Do not invent metrics that the backend does not provide.
15. Use realistic but fictional demo data.

---

# 13. React Route Map

```text
/login
/forgot-password
/forbidden

/tracker/overview
/tracker/beneficiaries
/tracker/beneficiaries/:beneficiaryId
/tracker/beneficiaries/:beneficiaryId/journey
/tracker/beneficiaries/:beneficiaryId/programmes
/tracker/beneficiaries/:beneficiaryId/milestones
/tracker/beneficiaries/:beneficiaryId/documents
/tracker/beneficiaries/:beneficiaryId/activity
/tracker/journeys
/tracker/progress
/tracker/recommendations
/tracker/recommendations/:recommendationId
/tracker/attention
/tracker/programmes
/tracker/programmes/:programCode
/tracker/reports

/portal/dashboard
/portal/beneficiaries
/portal/beneficiaries/register
/portal/beneficiaries/:beneficiaryId
/portal/programmes
/portal/programmes/:programCode
/portal/enrollments
/portal/enrollments/new
/portal/enrollments/:enrollmentId
/portal/enrollments/:enrollmentId/update-status
/portal/enrollments/:enrollmentId/milestones/new
/portal/updates

/admin/integrations
/admin/integrations/events
/admin/integrations/events/:eventId
/admin/reconciliation
/admin/systems
/admin/users
/admin/audit

/notifications
/profile
/help
```

---

# 14. Suggested React Folder Structure

```text
src/
├── app/
│   ├── router.jsx
│   ├── providers.jsx
│   └── theme.js
├── assets/
├── components/
│   ├── charts/
│   ├── data-display/
│   ├── feedback/
│   ├── forms/
│   ├── layout/
│   └── navigation/
├── features/
│   ├── alerts/
│   ├── auth/
│   ├── beneficiaries/
│   ├── dashboard/
│   ├── enrollments/
│   ├── integrations/
│   ├── journeys/
│   ├── programmes/
│   ├── recommendations/
│   ├── reports/
│   └── users/
├── hooks/
├── layouts/
│   ├── TrackerLayout.jsx
│   ├── ProgrammePortalLayout.jsx
│   └── AuthLayout.jsx
├── pages/
├── services/
│   ├── apiClient.js
│   └── endpoints.js
├── styles/
│   ├── tokens.css
│   └── globals.css
├── utils/
└── main.jsx
```

---

# 15. Implementation Order

## UI Phase A: Foundation

1. Add fonts and design tokens.
2. Create application theme.
3. Create AppShell, Sidebar, and TopHeader.
4. Create shared buttons, inputs, cards, chips, tables, dialogs, and states.
5. Create responsive breakpoints.

## UI Phase B: Unified Tracker Core

1. Overview dashboard
2. Beneficiary directory
3. Beneficiary 360° shell
4. Journey tab
5. Programmes tab
6. Milestones tab
7. Activity tab
8. Progress tracker

## UI Phase C: Decision and Monitoring

1. Recommendations queue
2. Recommendation detail
3. Attention Centre
4. Reports
5. Integration Monitor
6. Event detail
7. Reconciliation

## UI Phase D: Programme Portal

1. Portal dashboard
2. Registration wizard
3. Beneficiary directory/detail
4. Programme directory/detail
5. Create enrolment
6. Enrolment detail
7. Update status
8. Milestone and completion flows
9. Updates history

## UI Phase E: Administration and Quality

1. Authentication pages
2. User management
3. Audit log
4. Notifications
5. Help/demo guide
6. Loading, empty, error, and permission states
7. Accessibility testing
8. Responsive testing
9. Visual consistency review

---

# 16. Copilot Implementation Instructions

When implementing this specification:

1. Work on one UI phase at a time.
2. Inspect existing React files before changing code.
3. Do not replace working backend logic.
4. Create shared components before duplicating UI.
5. Use the exact design tokens from this document unless a technical limitation requires a documented change.
6. Implement desktop, tablet, and mobile behaviour for each page.
7. Use mock data only until the relevant API is available.
8. Clearly label mock data and replace it with API calls when endpoints exist.
9. Run the frontend after each significant change.
10. Fix compilation, console, accessibility, and responsive-layout errors before moving forward.
11. Do not claim a page is complete until navigation, interaction, loading, empty, error, and responsive states are tested.
12. After completing a page, report:
    - Files created or changed
    - Components reused
    - Route added
    - API used or mock-data dependency
    - Tests completed
    - Remaining limitations
13. Stop after the current requested page or UI phase and wait for the instruction: `Go to the next UI phase`.

---

# 17. Final UI Acceptance Criteria

The UI is complete when:

- The visual style consistently follows the white and green reference direction.
- Both portals have distinct but related navigation.
- All listed routes render valid pages.
- Beneficiary registration works as a multi-step flow.
- Beneficiary 360° shows a complete cross-programme journey.
- Dashboard metrics and charts use API-backed or explicitly labelled mock data.
- Recommendations explain their reasons and require review.
- Alerts can be filtered and resolved.
- Integration events can be inspected and retried by authorised users.
- Every core page supports loading, empty, error, and success states.
- Keyboard navigation and focus styling work.
- Mobile layouts remain usable at 320px width.
- No real beneficiary data, secret, copied logo, or proprietary brand asset is embedded.

