# Project Decisions & Implementation Log

This document records the major implementation decisions and feature changes made to the **Attendance Management & Analytics System**.

Its purpose is to help future developers understand:

* What was changed
* Why the change was required
* Which files/components are involved
* How the implementation works
* What behavior should be expected after the changes

---

# 1. Attendance & Absence Analysis

## Objective

The attendance analytics system originally focused primarily on **absence-related analytics**. The application contained charts and forecasting features for:

* Absence by day
* Absence by subject
* Absence by time slot
* Absence forecasting
* Prescriptive suggestions related to absences

However, there was no equivalent analytical experience for students who were **Present**.

The system was therefore extended to support two separate analysis modes:

1. **Present / Attendance Analysis**
2. **Absence Analysis**

The user can switch between both modes without leaving the attendance analytics page.

---

# 2. Decision: Present and Absence Navigation Using Query Parameters

## Implementation

The attendance page now uses the following query parameters:

```text
/attendance?tab=attendance
/attendance?tab=absence
```

The sidebar option previously labelled **Attendance** was renamed to **Present** so that it matches the terminology used by the Dashboard's **Present** and **Absent** cards.

Navigation links across the application were updated, including:

* `/dashboard`
* `/attendance`
* `/report`
* `/student`
* `/teacher`
* `/subject`

The relevant navigation options now point to the appropriate attendance tab.

## Why this was changed

Previously, both attendance-related navigation items pointed to:

```text
/attendance
```

As a result, the page could not reliably determine which analysis mode the user intended to open.

Using query parameters provides an explicit URL state:

```text
?tab=attendance
```

means Present/Attendance analysis.

```text
?tab=absence
```

means Absence analysis.

## Benefits

* The selected tab can be represented directly in the URL.
* Pages can be opened directly in a specific analysis mode.
* Browser navigation works more naturally.
* The Present and Absence options are symmetrical.
* The application does not need separate pages for essentially the same analytics interface.

---

# 3. Decision: Client-Side Tab Switching with History API

## Implementation

Inside:

```text
app/attendance/page.tsx
```

the `handleNavigation` logic was updated.

When the user is already on `/attendance`, switching between Present and Absence does not require a complete page reload.

The application:

1. Updates the query parameter using:

```javascript
window.history.pushState()
```

2. Updates the React `activeNav` state.
3. Re-renders the relevant analytics content.

Example:

```text
/attendance?tab=attendance
        ↓
User selects Absence
        ↓
/attendance?tab=absence
        ↓
activeNav = "absence"
        ↓
Absence analytics rendered
```

## Why this was changed

A complete page reload is unnecessary when only the analysis mode changes.

Using the History API provides a smoother single-page experience while still keeping the URL synchronized with the current state.

## Result

Switching between Present and Absence feels like changing tabs rather than navigating to a completely different page.

---

# 4. Decision: Present Analytics Added to Match Absence Analytics

## Implementation

Five new attendance-analysis helper functions were introduced in:

```text
app/attendance/page.tsx
```

### `getPresenceByDay()`

Calculates student presence across different days of the week.

This allows the system to identify days with:

* High attendance
* Low attendance
* Consistent attendance patterns

---

### `getPresenceBySubject()`

Calculates presence statistics for individual subjects.

This helps identify:

* Subjects with high attendance
* Subjects with lower engagement
* Attendance differences between subjects

---

### `getPresenceByTime()`

Calculates attendance based on class time slots.

This can reveal patterns such as:

* Higher attendance during morning classes
* Lower attendance during later periods
* Time slots with consistently strong engagement

---

### `predictNextNDaysPresence()`

Generates a forecast for future attendance using the available attendance data.

The implementation uses **linear regression** to estimate upcoming presence trends.

The forecast is intended as an analytical indicator rather than a guaranteed prediction.

---

### `prescriptiveSuggestionsPresence()`

Generates recommendations based on attendance patterns.

Examples of recommendations include:

* Scheduling important lessons on high-attendance days
* Identifying periods with strong student engagement
* Recognizing consistently high attendance
* Encouraging improvement where attendance is declining

## Why this was changed

Previously, the analytical experience was heavily centered around absence.

Adding equivalent Present analytics creates feature parity between the two modes.

The application can now answer both:

> "When are students absent?"

and:

> "When are students most consistently present?"

---

# 5. Decision: Conditional Rendering of Present and Absence Dashboards

## Implementation

The main attendance page conditionally renders its content according to:

```text
activeNav
```

The two primary states are:

```text
attendance
absence
```

When:

```text
activeNav === "attendance"
```

the Present/Attendance analytics are displayed.

When:

```text
activeNav === "absence"
```

the Absence analytics are displayed.

The following UI elements are also updated dynamically:

* Breadcrumbs
* Page heading
* Analytics sections
* Charts
* Forecasts
* Prescriptive suggestions

## Why this was changed

Displaying both sets of analytics simultaneously would make the page unnecessarily large and difficult to understand.

Conditional rendering keeps the interface focused on the analysis the user selected.

---

# 6. Decision: Profile Dropdown Refactored to an Uncontrolled Component

## Implementation

The profile dropdown was refactored to remove unnecessary local state such as:

```javascript
isProfileOpen
```

The dropdown is now controlled by the dropdown component itself.

This change was applied across the major application pages:

```text
/dashboard
/attendance
/report
/student
/subject
/teacher
```

## Why this was changed

The dropdown component already provides its own open/close behavior.

Maintaining additional React state for the same behavior introduced unnecessary complexity and could lead to state synchronization issues.

Using the component's native behavior makes the implementation simpler and more reliable.

---

# 7. Decision: Radix/shadcn Ref Forwarding Fixed

## Problem

The project uses Radix UI-based dropdown components through shadcn UI.

The dropdown trigger uses:

```text
<DropdownMenuTrigger asChild>
```

Radix relies on forwarding a React `ref` to the trigger element.

The project's UI components were not correctly forwarding refs.

As a result, the trigger boundary could lose the ref required by Radix, causing dropdown interactions such as the profile menu and notification menu to behave incorrectly.

## Implementation

The following components were updated to use `React.forwardRef`:

```text
Button
DropdownMenuTrigger
DropdownMenuContent
DropdownMenuItem
```

The changes allow refs to correctly propagate through the component hierarchy.

## Result

Radix can now correctly identify and control the underlying trigger elements.

This fixes dropdown interaction problems and allows the menus to open normally.

---

# 8. Decision: Notification Bell Converted into a Functional Dropdown

## Implementation

The notification/bell icon was converted from a static UI element into a functional notification dropdown.

The change was applied across:

```text
/dashboard
/attendance
/report
/student
/subject
/teacher
```

## Purpose

The notification interface now provides a dedicated location for displaying system alerts and attendance-related notifications.

The implementation also uses the corrected ref-forwarding behavior described above.

---

# 9. Decision: Backend-Driven Attendance Report Generation

## Objective

The system now supports exporting attendance records into:

* PDF
* Excel (`.xlsx`)

Report generation is handled by the FastAPI backend rather than being generated entirely in the browser.

---

# 10. Attendance Report API

## Backend Location

The main backend implementation is located in:

```text
backend/main.py
```

The report system contains a reusable filtered attendance query:

```text
query_filtered_attendance
```

This function retrieves attendance information by joining the relevant database tables, including:

```text
Attendance
Student
Subject
```

## Supported Filters

The report query supports filtering by:

```text
student_id
teacher_id
subject_id
course
department
semester
date_from
date_to
month
```

This allows reports to be generated for either a specific student/subject or a broader class-level dataset.

---

# 11. Attendance Report Endpoints

The following endpoints were added/implemented.

## JSON Report Data

```http
GET /api/reports/attendance
```

Returns attendance records and summary statistics.

This endpoint is used by the frontend to display the report preview.

---

## PDF Export

```http
GET /api/reports/attendance/pdf
```

Generates and downloads a PDF attendance report.

PDF generation is implemented using:

```text
ReportLab
```

The generated report contains:

* System/application header
* Report metadata
* Summary metrics
* Attendance records
* Formatted attendance table

---

## Excel Export

```http
GET /api/reports/attendance/excel
```

Generates and downloads an Excel workbook.

Excel generation is implemented using:

```text
openpyxl
```

The spreadsheet contains formatted columns such as:

```text
Date
Student ID
Student Name
Subject
Status
Time
Teacher
```

Summary information is also included below the attendance records.

---

# 12. Decision: Multi-Filter Report Generator UI

## Frontend Location

```text
app/report/page.tsx
```

A dedicated **PDF & Excel Reports** section was added to the Reports page.

The section uses:

```text
defaultValue="exports"
```

to provide a dedicated export/reporting interface.

## Available Filters

The report generator provides filters for:

* Student
* Teacher
* Subject
* Class/Section
* Semester
* Date From
* Date To
* Month

## Export Buttons

Two primary actions are available:

```text
Download PDF
Download Excel
```

The buttons call the corresponding FastAPI endpoints and trigger browser downloads.

---

# 13. Decision: Live Attendance Report Preview

Before downloading a report, users can view the filtered data directly in the application.

## Summary Metrics

The preview displays:

* Total Classes
* Present
* Absent
* Late
* Attendance Percentage

## Records Table

The filtered attendance records are also displayed in a table.

## Why this was added

Users should be able to verify that the selected filters produced the expected dataset before generating a file.

This reduces the possibility of downloading an incorrect report and having to repeat the process.

---

# 14. Decision: Attendance Calendar Heatmap

## Objective

A calendar-based attendance heatmap was added to provide a visual overview of attendance patterns over time.

## Component

The reusable component is:

```text
components/attendance-heatmap.tsx
```

It is integrated into:

```text
app/dashboard/page.tsx
```

## Why a reusable component was created

The heatmap is an independent visualization that may be useful on multiple pages in the future.

Keeping it inside its own component makes it easier to:

* Maintain
* Reuse
* Test
* Extend
* Add additional filters

---

# 15. Attendance Heatmap API

The heatmap receives aggregated attendance information through:

```http
GET /api/analytics/heatmap
```

The backend aggregates attendance by date:

```text
YYYY-MM-DD
```

For each date, the system calculates:

* Present count
* Absent count
* Total classes
* Attendance percentage
* Activity level

---

# 16. Heatmap Activity Levels

The heatmap categorizes attendance using the following thresholds:

| Attendance         | Activity Level |
| ------------------ | -------------- |
| ≥ 85%              | High           |
| 60–84%             | Medium         |
| < 60%              | Low            |
| No attendance data | None           |

These categories are used to determine the visual intensity of each calendar tile.

## Purpose

The thresholds provide a simple way to distinguish strong, moderate, and weak attendance without requiring the user to inspect individual records.

---

# 17. Heatmap User Interface

The heatmap provides:

### Calendar Grid

Each day is represented by a tile.

The tile intensity represents the attendance level.

### Hover Tooltip

Hovering over a date displays:

```text
Date
Present
Absent
Total Classes
Attendance %
```

### Month Navigation

Users can move between months using:

```text
< Previous
> Next
```

### Filters

The heatmap supports filtering by:

* Student
* Subject
* Class/Section

### Legend

A visual legend explains the meaning of the attendance levels.

### Range Summary

The component also displays summary information for the currently selected range.

---

# 18. Overall Architecture After Changes

The major functionality can be understood as follows:

```text
                         ATTENDANCE SYSTEM
                                |
                +---------------+---------------+
                |                               |
          Present Analysis                Absence Analysis
                |                               |
        +-------+-------+               +-------+-------+
        |       |       |               |       |       |
       Day   Subject   Time            Day   Subject   Time
        |       |       |               |       |       |
        +-------+-------+               +-------+-------+
                |                               |
            Forecast                        Forecast
                |                               |
          Suggestions                       Suggestions


                         REPORTING
                            |
             +--------------+--------------+
             |                             |
        Live Preview                  File Export
             |                             |
       Summary + Table             +-------+-------+
                                  |               |
                                PDF             Excel


                         DASHBOARD
                            |
                    Attendance Heatmap
                            |
             +--------------+--------------+
             |              |              |
          Student        Subject       Class/Section
             |
        Calendar View
```

---

# 19. Main Files Changed

The major implementation areas are:

```text
app/
├── attendance/
│   └── page.tsx
│
├── dashboard/
│   └── page.tsx
│
└── report/
    └── page.tsx

components/
└── attendance-heatmap.tsx

backend/
└── main.py
```

Additionally, shared UI/navigation components and configuration may have been updated to support:

* Present/Absence navigation
* Dropdown behavior
* Ref forwarding
* Notification menus

---

# 20. Developer Notes

## Attendance Tab State

When working on the attendance page, maintain the relationship between:

```text
URL query parameter
        ↕
activeNav React state
        ↕
Rendered analytics
```

The expected values are:

```text
attendance
absence
```

Avoid introducing separate pages for these two modes unless there is a strong architectural reason.

---

## Report Filters

When adding a new report filter, the filter should ideally be supported consistently by:

```text
Frontend filter
       ↓
API query parameter
       ↓
query_filtered_attendance()
       ↓
JSON / PDF / Excel
```

This prevents the preview and exported reports from producing different datasets.

---

## Heatmap

The heatmap should remain independent from the Dashboard layout as much as possible.

Business/data calculations should preferably remain in the backend or dedicated data utilities, while:

```text
attendance-heatmap.tsx
```

should primarily be responsible for displaying and interacting with the data.

---

# 21. Summary of Decisions

| #  | Decision                         | Main Purpose                            |
| -- | -------------------------------- | --------------------------------------- |
| 1  | Present/Absence query parameters | Maintain explicit attendance tab state  |
| 2  | History API tab switching        | Avoid unnecessary page reloads          |
| 3  | Present analytics functions      | Provide parity with absence analytics   |
| 4  | Conditional rendering            | Keep the UI focused and clean           |
| 5  | Uncontrolled profile dropdown    | Simplify dropdown state management      |
| 6  | Ref forwarding                   | Fix Radix/shadcn trigger behavior       |
| 7  | Notification dropdown            | Provide functional system notifications |
| 8  | Backend PDF/Excel generation     | Generate reliable professional reports  |
| 9  | Multi-filter report UI           | Allow granular report generation        |
| 10 | Live report preview              | Verify data before export               |
| 11 | Attendance heatmap               | Visualize attendance patterns over time |
| 12 | Heatmap filters/navigation       | Make attendance trends interactive      |

---

# 22. Expected End Result

After these changes, the application provides a more complete attendance analytics workflow:

```text
Dashboard
   ↓
View Present / Absent overview
   ↓
Attendance Analytics
   ↓
Choose:
   ├── Present
   │     ├── Day Analysis
   │     ├── Subject Analysis
   │     ├── Time Analysis
   │     ├── Forecast
   │     └── Suggestions
   │
   └── Absence
         ├── Day Analysis
         ├── Subject Analysis
         ├── Time Analysis
         ├── Forecast
         └── Suggestions

Reports
   ↓
Apply Filters
   ↓
Preview Attendance Data
   ↓
Download
   ├── PDF
   └── Excel

Dashboard
   ↓
Attendance Heatmap
   ↓
Identify attendance patterns by date
```

The overall objective of these changes is to transform the application from an **absence-focused attendance system** into a more complete **attendance intelligence and reporting platform**, while keeping Present and Absence analytics consistent, navigable, and extensible.
