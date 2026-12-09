# Project Definition

**Status:** Draft baseline — detailed scope and acceptance criteria remain to be confirmed.

## Purpose

Build a connected digital ecosystem for Rotary Club of Rudramati Kathmandu, consisting of a public website, a member-facing mobile application, and an administration dashboard backed by one shared backend and database.

## Product surfaces

### Public website
Provides public information about the club, leadership, activities, projects, news, events, and contact details. Public content must be accessible without member login.

### Member mobile application
Provides authenticated members with relevant club information and member-facing features. The initial feature set and release priorities will be confirmed in product planning.

### Administration dashboard
Allows authorized club administrators and content managers to manage members, roles, projects, news, announcements, events, and media according to approved permissions.

### Shared backend
Provides data persistence, authentication, authorization, file storage, server-side operations, and APIs for the website, admin dashboard, and mobile application.

## Core principles

- Enter information once and reuse it across authorized product surfaces.
- Enforce access at the backend/database layer, not only in the UI.
- Keep public and member-only content clearly separated.
- Start with one club; do not build multi-club SaaS functionality unless approved requirements justify it.
- Prefer a small, maintainable first release over speculative features.

## Scope control

The exact MVP feature list, user roles, content types, and release acceptance criteria are not finalized by this document. They must be approved in the product and roadmap workstreams before implementation.
