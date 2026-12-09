# Development Roadmap

**Status:** Proposed. The first milestone and its acceptance criteria need project-owner approval.

## First milestone: publish a club announcement

1. Confirm how a person becomes an approved club member, who can grant admin access, and whether admin sign-in needs a Next.js server runtime.
2. Define the announcement schema and permission matrix. Add Supabase migrations, development fixtures, and RLS tests before wiring up the apps.
3. Connect the admin publish form, public website announcements, and signed-in member app to the same data.

Proposed acceptance criteria:

- An authorized admin can publish an announcement for the public or for approved members only.
- An anonymous visitor can read published public announcements. An approved member can also read published member-only announcements.
- An ordinary member, an unapproved signed-in account, and an anonymous visitor cannot publish. An unapproved account cannot read member-only announcements.
- Database policy tests cover allowed and denied access. Verify the publish-and-read workflow in both apps.

Defer events, projects, uploads, and the full member management dashboard until their scope is agreed.

## Full roadmap

The roadmap must define:
- Releases and milestones.
- Dependencies and sequencing.
- Deliverables and acceptance criteria.
- Required tests and security checks.
- Explicit exclusions and deferred work.

Do not treat feature ideas or earlier scope proposals as committed release requirements until they are reviewed and approved.
