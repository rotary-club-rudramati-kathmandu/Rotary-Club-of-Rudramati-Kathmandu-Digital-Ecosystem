import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  requestScoped,
  resolveMembershipAccess,
} from "@/lib/membership-resolution";
import type { MembershipAccess } from "@/lib/membership-resolution";

export type { MemberProfile, MembershipAccess } from "@/lib/membership-resolution";

async function loadMembershipAccess(): Promise<MembershipAccess> {
  const supabase = await createSupabaseServerClient();
  return resolveMembershipAccess(supabase);
}

export const getMembershipAccess = requestScoped(loadMembershipAccess);
