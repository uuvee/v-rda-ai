import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { PATIENT_IDS } from "./vaarda";

const capability = z.string().uuid();
async function hash(token: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(bytes), (x) => x.toString(16).padStart(2, "0")).join("");
}
// Standalone deployments (e.g. the public portfolio demo) run without a database:
// progress then stays in the visitor's browser only.
function cloudSaveEnabled() {
  return Boolean(process.env["SUPABASE_URL"] && process.env["SUPABASE_SERVICE_ROLE_KEY"]);
}
// Isolated synthetic sessions are authorized by a private capability, not clinical roles.
export const readDemoSession = createServerFn({ method: "POST" })
  .inputValidator(z.object({ token: capability }))
  .handler(async ({ data }) => {
    if (!cloudSaveEnabled()) return { state: null, ok: false, local: true };
    const tokenHash = await hash(data.token);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin
      .from("synthetic_demo_sessions")
      .select("state")
      .eq("token_hash", tokenHash)
      .maybeSingle();
    if (error) return { state: null, ok: false, local: false };
    return { state: typeof row?.state === "string" ? row.state : null, ok: true, local: false };
  });
export const saveDemoSession = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      token: capability,
      state: z
        .string()
        .max(150000)
        .refine((s) => {
          try {
            const v = JSON.parse(s);
            return (
              Array.isArray(v.patients) &&
              v.patients.length === PATIENT_IDS.length &&
              v.patients.every((p: { id?: string }) =>
                (PATIENT_IDS as readonly string[]).includes(p.id ?? ""),
              )
            );
          } catch {
            return false;
          }
        }),
    }),
  )
  .handler(async ({ data }) => {
    if (!cloudSaveEnabled()) return { ok: false, local: true };
    const tokenHash = await hash(data.token);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("synthetic_demo_sessions")
      .upsert({ token_hash: tokenHash, state: data.state, updated_at: new Date().toISOString() });
    return { ok: !error, local: false };
  });
