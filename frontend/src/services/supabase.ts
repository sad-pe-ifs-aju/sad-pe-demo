import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export class SupabaseRequestError extends Error {
  constructor(
    message: string,
    readonly code: string,
  ) {
    super(message);
    this.name = "SupabaseRequestError";
  }
}

let client: SupabaseClient | null = null;

function getClient(): SupabaseClient {
  if (client) return client;

  const url = import.meta.env.VITE_SUPABASE_URL;
  const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !publishableKey) {
    throw new Error(
      "Configure VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY para conectar ao Supabase.",
    );
  }

  client = createClient(url, publishableKey);
  return client;
}

export async function callSupabaseRpc(
  name: string,
  args?: Record<string, unknown>,
  signal?: AbortSignal,
): Promise<unknown> {
  let request = getClient().rpc(name, args);
  if (signal) request = request.abortSignal(signal);

  const { data, error } = await request;
  if (error) throw new SupabaseRequestError(error.message, error.code);
  return data;
}
