import { createBrowserClient } from '@supabase/ssr';

export function createClient() {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!rawUrl || !supabaseAnonKey || rawUrl.includes('your-supabase-url')) {
    return null;
  }

  // Sanitize URL by removing any trailing /rest/v1 or trailing slashes
  const supabaseUrl = rawUrl.trim().replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '');

  return createBrowserClient(supabaseUrl, supabaseAnonKey);
}

