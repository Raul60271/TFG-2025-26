import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm';

// Configuración de conexión al proyecto de Supabase (URL pública y clave anon)
const SUPABASE_URL = 'https://ymwuwkptaqaptoyvbnbk.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_SwsT7Ttgb-RaAdDNiqvDlw_GeFffyp7';

// Cliente compartido de Supabase utilizado por los módulos de autenticación y datos
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);