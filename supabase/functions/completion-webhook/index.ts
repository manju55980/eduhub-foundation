import { createClient } from "jsr:@supabase/supabase-js@2";

import {
  bindCompletionReader,
  bindCompletionStore,
  handleCompletionWebhook,
} from "../_shared/student-integrations.ts";
import type { EventWriteClient } from "../_shared/student-integrations.ts";

declare const Deno: {
  serve: (handler: (request: Request) => Response | Promise<Response>) => void;
  env: { get(name: string): string | undefined };
};

Deno.serve((request) => {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const client =
    supabaseUrl && serviceKey
      ? createClient(supabaseUrl, serviceKey, {
          auth: { persistSession: false, autoRefreshToken: false },
        })
      : null;

  return handleCompletionWebhook(request, {
    webhookSecret: Deno.env.get("COMPLETION_WEBHOOK_SECRET"),
    hubspotToken: Deno.env.get("HUBSPOT_ACCESS_TOKEN"),
    store: client ? bindCompletionStore(client as EventWriteClient) : null,
    reader: client ? bindCompletionReader(client as EventWriteClient) : null,
    fetchImpl: fetch,
  });
});
