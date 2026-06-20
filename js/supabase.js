import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPABASE_URL = "https://ohdaytlxcqryrpqiqign.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_PAK-ZqxRqatn5UgSkxnVkw_9Zz2D4q6";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
