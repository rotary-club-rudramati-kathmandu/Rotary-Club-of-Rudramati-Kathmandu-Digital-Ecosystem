import "server-only";

import type { Database } from "@rotary/database";
import { createClient } from "@supabase/supabase-js";
import { inspectSupabaseServiceConfiguration } from "./admin-config";

export function createSupabaseAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const configuration = inspectSupabaseServiceConfiguration({
    url,
    serviceRoleKey,
  });

  if (!configuration.ok || !url || !serviceRoleKey) {
    throw new Error(
      configuration.ok
        ? "NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required for administrative operations."
        : "Supabase administrative configuration is invalid. Check the configured project URL and service-role key.",
    );
  }

  return createClient<Database>(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });
}
