# Admin manual browser QA checklist

**Scope:** `/admin` (Super Admin overview) and `/admin/members` (Club Admin + Super Admin member management).
**Prepared:** 19 December 2026.
**Status:** Ready for manual verification. No screenshots were captured by the oversight agent (no browser automation available); visual Figma compliance is **not verified** because the approved frames could not be inspected (Figma MCP Starter-plan tool limit).

## How to use

1. Log in manually in the browser. Do not share credentials or place them in code/docs.
2. Use a Super Admin account for the `/admin` checks and both a Club Admin and a Super Admin account for the `/admin/members` checks.
3. Check each route at desktop (`>=1280px`), tablet (`768–1024px`) and mobile (`375–430px`) widths.
4. Record pass/fail and a short note per item. Do not treat an unverified item as passing.

## Preconditions

- Local web app at `http://localhost:3000` (already running; do not restart it for this checklist).
- Local Supabase at `54321` with seeded membership data if you want non-empty lists; empty states are also valid and should be checked.
- `EMAIL_DELIVERY_ENABLED` remains off. Invitation/approval records may be created; real email delivery is not expected. Verify records and preview pages, not inboxes.

## `/admin` — Super Admin overview

| # | Check | Expected |
|---|---|---|
| 1 | Signed-out request to `/admin` | Redirect to `/login`. |
| 2 | Club Admin request to `/admin` | Redirect to `/admin/members`. Super Admin only sees the overview. |
| 3 | Header, sidebar and active nav item | Rotary navy/white/gold tokens; "Overview" highlighted; role shown as Super Admin. |
| 4 | Mobile menu button | Opens a focus-trapped drawer; Escape closes it and returns focus to the button; links close it on navigation. |
| 5 | Stat cards (two rows) | Counts match the database; warning tone only when the related count is non-zero; no placeholder figures. |
| 6 | Membership breakdown and invitation status | Active/pending/declined/revoked and outstanding/failed values match the membership tables. |
| 7 | "Recent administration activity" | Shows real audit events with timestamps, or the empty state when none exist. |
| 8 | "Published club register" | Counts match published content; every card links to the correct admin page. |
| 9 | Quick actions and shortcut links | All destinations resolve; no "Planned" item behaves like a link. |
| 10 | Data-load failure | If the dashboard data layer throws, the page shows "Overview unavailable" and no misleading numbers. |

## `/admin/members` — member management

### Shared (Club Admin and Super Admin)

| # | Check | Expected |
|---|---|---|
| 1 | Signed-out / pending / rejected / revoked access | Redirect to `/login`, `/pending-approval` or `/membership-unavailable` respectively. |
| 2 | Eyebrow reflects role | "Club Admin workspace" for admins, "Membership administration" for Super Admins. |
| 3 | Stat cards | Active, pending approvals, pending invitations and delivery issues match the tables; warning tone only for non-zero counts. |
| 4 | "Invite a new member" form | Email validation, pending state ("Sending…"), server error/success feedback appears below the form without displacing other controls. |
| 5 | "Access guidance" | States that membership status and roles are enforced server-side, and that reissued links invalidate older ones. |
| 6 | Pending memberships | One card per pending account with name, email, registration date, optional note, Approve (primary) and Decline (secondary). Empty state shown when none. |
| 7 | Approve / Decline | Buttons disable while pending; feedback appears in its own row; the card moves to the correct section after revalidation. |
| 8 | Recent invitations | Email, status badge, delivery badge and expiry date shown. Reissue/Revoke buttons appear only for valid statuses. |
| 9 | Reissue link | Disabled while pending; feedback appears below the button row; earlier links are invalidated (verify via DB/preview, not email). |
| 10 | Revoke invitation | Available only for pending invitations; feedback appears below the button row. |
| 11 | Approved members | Name, email and role badge shown; active `member` accounts offer "Revoke membership". |
| 12 | Rejected/revoked members | Section appears only when records exist; "Send new invitation" shown per record. |
| 13 | Responsive layout | At tablet/mobile widths, action buttons wrap below member details and remain tappable (`min-h-10`+); no horizontal overflow, including long email addresses. |
| 14 | Feedback layout after submission | Success/error text never pushes sibling action buttons into a new row. |

### Super Admin only

| # | Check | Expected |
|---|---|---|
| 15 | "Grant administrator" | Visible only for active `member` accounts; persists role as super-admin-only action. |
| 16 | "Revoke administrator" | Visible only for active `admin` accounts. |
| 17 | "Transfer Super Admin authority" | Collapsed `<details>`; expands to a confirm button; action is server-authorized. |
| 18 | Club Admin view | Log in as a Club Admin: items 15–17 and the `/admin` overview are **not** visible/reachable. |

## Notes and limitations

- UI role visibility is informational only (`content/admin-navigation.ts`). Authorization remains server-side (`getMembershipAccess`, server actions, RLS/RPCs). Do not report a UI-hidden control as a security fix.
- Figma frame inspection was blocked; spacing/typography/colour choices follow the existing Rotary token system and admin components, not a verified approved design. List any deviations you spot rather than assuming they are intentional.
- Automated checks for this pass: shared/web typecheck, web lint, web tests, mobile typecheck/lint. Record their results in the final report; they do not replace this visual QA.
- Do not apply hosted migrations, send real invitations, or change environment configuration as part of this checklist.
