# ADR-0003: Separate web and native UI components

- **Status:** Accepted
- **Date:** 2026-12-10
- **Decision owners:** Project owner / technical lead

## Context

The web application uses browser DOM elements and web styling. The mobile application uses React Native native primitives and platform-specific interaction patterns.

## Decision

Share framework-independent logic, not visual components, between Next.js and React Native in the initial release.

- Web components live in `apps/web`.
- Native components live in `apps/mobile`.
- Shared schemas, types, constants, and pure utilities live in `packages/shared`.

## Consequences

This avoids forcing incompatible UI primitives into one abstraction. The website and admin dashboard can still reuse the same web components. Revisit a dedicated UI package only when a clear requirement and compatible component strategy exist.
