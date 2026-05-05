import "server-only";
import { createClient } from "@supabase/supabase-js";

// Service-role client — full DB access, no RLS. Server-only.
export function createServerClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  );
}
