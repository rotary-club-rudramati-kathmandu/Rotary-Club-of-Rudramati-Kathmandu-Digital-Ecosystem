# Security and Permissions

**Status:** Pending detailed design.

Security requirements:
- Enforce authorization in PostgreSQL RLS and trusted server-side operations.
- Never expose Supabase service-role keys or privileged credentials in client apps.
- Use least privilege for every role and policy.
- Separate public, authenticated-member, and administrative access.
- Validate all untrusted input.
- Protect uploads with explicit authorization and file constraints.
- Keep secrets in environment configuration, not source control.
- Define account lifecycle, role assignment, audit needs, backup, and recovery procedures before production launch.

The initial role names and permission matrix must be approved before implementation; UI visibility alone is never an authorization control.
