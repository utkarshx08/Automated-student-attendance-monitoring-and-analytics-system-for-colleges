# Attendance System Architecture & Development Rules

These rules enforce the architectural patterns, state management standards, and design invariants established in `decision.md`.

## 1. Analytics & Navigation Conventions
- **Tab State via Query Parameters**: Always maintain explicit URL tab state using `?tab=attendance` (Present) and `?tab=absence` (Absence). Do not use plain `/attendance` without query parameters for deep-linking.
- **Single-Page Transitions**: When navigating between Present and Absence views within `/attendance`, update URL state via `window.history.pushState` and React state `activeNav` to prevent full page reloads.
- **Analytical Parity**: Any new analytical feature or chart added to Absence analysis MUST have an equivalent implementation for Present (Attendance) analysis (e.g., breakdown by day, subject, time slot, linear regression forecast, and prescriptive suggestions).

## 2. Report Export Guidelines (PDF & Excel)
- **Server-Side Generation**: Report generation must be processed in FastAPI (`backend/main.py`) using Python libraries (`reportlab` for PDF, `openpyxl` for Excel) rather than client-side HTML conversion.
- **Unified Querying**: Use `query_filtered_attendance()` in `backend/main.py` for all report endpoints (`/api/reports/attendance`, `/api/reports/attendance/pdf`, `/api/reports/attendance/excel`) to guarantee identical dataset filtering across JSON preview, PDF, and Excel downloads.
- **Filter Support**: Maintain consistent filter parameters (`student_id`, `teacher_id`, `subject_id`, `course`, `department`, `semester`, `date_from`, `date_to`, `month`).

## 3. Attendance Heatmap Standards
- **Daily Aggregation Endpoint**: Use `GET /api/analytics/heatmap` to query and aggregate attendance by date (`YYYY-MM-DD`).
- **Activity Tiers**:
  - High ($\ge$85%): Emerald Green
  - Medium (60–84%): Amber Yellow
  - Low (<60%): Rose Red
  - No Data (0% / No classes): Muted Gray
- **Component Isolation**: Keep `AttendanceHeatmap` inside `components/attendance-heatmap.tsx` fully modular with internal month navigation, filters, hover tooltips, visual legend, and range metrics.

## 4. React 18 & Radix UI Component Guardrails
- **Ref Forwarding**: All custom UI buttons and triggers passed as `asChild` to Radix UI components (`<DropdownMenuTrigger asChild>`) MUST be wrapped in `React.forwardRef` to ensure proper ref propagation and menu toggle functionality.
- **Uncontrolled Dropdowns**: Prefer uncontrolled component patterns for dropdown menus (Profile, Notifications) to prevent state desynchronization.
