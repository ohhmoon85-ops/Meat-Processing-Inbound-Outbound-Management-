import { createClient } from '@supabase/supabase-js';

/** API 라우트 전용 서버 클라이언트 (service role key 사용, RLS 무시) */
export function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}
