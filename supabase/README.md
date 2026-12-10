# Local Supabase

Install the [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started) with JSONC config support (this repo uses CLI 3.5.0), and start Docker Desktop or Podman. From the repository root:

```sh
supabase start
supabase status
```

Studio is available at [127.0.0.1:54323](http://127.0.0.1:54323) with the default config. The local API uses port `54321`, and the email testing UI uses `54324`. No hosted Supabase account or project link is needed. Run `supabase stop` when finished.

## When the first backend feature is approved

1. Create schema and policy changes with `supabase migration new <name>` and commit the SQL under `supabase/migrations/`.
2. Add only synthetic fixtures to `seed.sql`. Use `supabase db reset` to rebuild the **local** database from migrations and seed data; this discards changes made directly to the local database.
3. Generate TypeScript types from the migrated local schema with `supabase gen types --lang typescript --schema public`. Commit the generated output in `packages/database/src/` and export its types from that package.
4. Add tests for anonymous, approved-member, and admin access alongside the corresponding RLS policies.

The apps do not yet use Supabase settings at runtime. When wiring them up, use the development URL and publishable key for public clients. Keep privileged keys in server-only configuration. A physical phone needs an API address reachable from that phone; `127.0.0.1` points back to the phone itself.
