# Database and API Design

**Status:** Pending detailed design.

Before database implementation, document:
- Entity relationship diagram.
- Tables, columns, constraints, indexes, and relationships.
- Public, authenticated-member, and administrative data boundaries.
- RLS policies and authorization matrix.
- Migration and seed-data conventions.
- API and Edge Function contracts.
- Generated TypeScript database type workflow.

All production schema changes must be represented by reviewed SQL migrations.
