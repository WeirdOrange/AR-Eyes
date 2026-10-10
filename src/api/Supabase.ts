import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://api.yourdomain.com'; // Your tunneled domain
const supabaseAnonKey = import.meta.env.VITE_PUBLIC_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);