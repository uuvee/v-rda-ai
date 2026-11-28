import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const capability = z.string().uuid();
async function hash(token: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(bytes), (x) => x.toString(16).padStart(2, "0")).join("");
}
// Isolated synthetic sessions are authorized by a private capability, not clinical roles.
export const readDemoSession = createServerFn({ method: "POST" })
  .inputValidator(z.object({ token: capability }))
  .handler(async ({ data }) => {
    const tokenHash = await hash(data.token);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin
      .from("synthetic_demo_sessions")
      .select("state")
      .eq("token_hash", tokenHash)
      .maybeSingle();
    if (error) return { state: null, ok: false };
    return { state: typeof row?.state === "string" ? row.state : null, ok: true };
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
              v.patients.length === 5 &&
              v.patients.every((p: { id?: string }) =>
                ["erik", "ingrid", "ahmed", "maria", "lars"].includes(p.id ?? ""),
              )
            );
          } catch {
            return false;
          }
        }),
    }),
  )
  .handler(async ({ data }) => {
    const tokenHash = await hash(data.token);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("synthetic_demo_sessions")
      .upsert({ token_hash: tokenHash, state: data.state, updated_at: new Date().toISOString() });
    return { ok: !error };
  });
