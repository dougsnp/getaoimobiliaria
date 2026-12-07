// Cliente Supabase com a service role: SOMENTE no servidor.
// Usado para a tabela portal_usuarios (senhas), que não pode ser lida pelo navegador.
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const chave = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

export const supabaseAdminConfigurado = Boolean(url && chave);

export const supabaseAdmin = supabaseAdminConfigurado
  ? createClient(url, chave, { auth: { persistSession: false } })
  : null;
