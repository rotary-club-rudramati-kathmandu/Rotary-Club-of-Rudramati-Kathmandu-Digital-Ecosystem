# Phase 2 research and content

Research captured on 10 December 2026 from the official Rotary Club of Rudramati Kathmandu website and Rotary International.

This folder is the Phase 2 content source of truth. `content.json` contains the verified, structured content consumed by `apps/web`; the accompanying notes explain provenance, gaps and publication limits. Update the JSON and its source notes together when the club provides corrections.

## Files

- [Club profile](./club-profile.md)
- [Leadership](./leadership.md)
- [Areas of Focus](./areas-of-focus.md)
- [Projects and impact](./projects-and-impact.md)
- [Events and activities](./events-and-activities.md)
- [News and updates](./news-and-updates.md)
- [Contact and membership](./contact-and-membership.md)
- [Sources](./sources.md)
- [Image manifest](./image-manifest.md)
- [Structured content](./content.json)

## Editorial rules

- Treat a fact as verified only when a source URL is recorded in `content.json` and [sources.md](./sources.md).
- Keep missing information labelled `CONTENT NEEDED`; do not fill gaps with plausible-sounding copy.
- Metrics are not carried over from the club homepage because its text and live display disagreed during research.
- Officially hosted project photos and board portraits are retained in `pending-permission/`, outside the web-served assets, with their original URLs and rights status recorded. They are not rendered by the site until the club confirms permission and any required consent.
- The official events page listed zero active events when checked. Past projects are shown as activities, not as upcoming events.
- The official club site exposed no separate news archive. News pages are limited to dated, official project reports and labelled as project updates.
- No account, membership application, payment or other backend flow is part of Phase 2.
