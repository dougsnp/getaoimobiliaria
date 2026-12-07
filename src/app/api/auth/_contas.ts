import { supabaseAdmin } from '@/lib/supabase-admin';
import { cvcrmConfigurado } from '@/lib/cvcrm';
import type { Sessao } from '@/lib/sessao';

export type Tipo = 'corretor' | 'imobiliaria';

// Quem entra como imobiliária: CPFs listados no servidor (não depende do CV).
const CPFS_IMOBILIARIA = (process.env.PORTAL_IMOBILIARIA_CPFS || '')
  .split(',').map((c) => c.replace(/\D/g, '')).filter(Boolean);
export const NOME_IMOBILIARIA = process.env.PORTAL_IMOBILIARIA_NOME || 'Imobiliária';

/** Modo demonstração: CV ou Supabase ainda não configurados. */
export const modoDemo = !cvcrmConfigurado || !supabaseAdmin;

export type Conta = { id?: string; senha_hash?: string | null; ativo: boolean; sessao: Omit<Sessao, 'exp'> };

/** Encontra quem pode entrar. Corretor precisa ter sido cadastrado pela imobiliária. */
export async function buscarConta(tipo: Tipo, documento: string): Promise<Conta | { erro: string }> {
  if (modoDemo) {
    return {
      ativo: true,
      sessao: tipo === 'corretor'
        ? { tipo, documento, nome: 'Corretor Demonstração', idcorretor: 0, imobiliaria: 'Imobiliária Demo', demo: true }
        : { tipo, documento, nome: 'Imobiliária Demonstração', imobiliaria: 'Imobiliária Demo', demo: true },
    };
  }
  if (tipo === 'imobiliaria' && !CPFS_IMOBILIARIA.includes(documento)) {
    return { erro: 'CPF não autorizado como imobiliária.' };
  }
  const { data, error } = await supabaseAdmin!.from('portal_usuarios')
    .select('id, nome, idcorretor_cv, senha_hash, ativo')
    .eq('tipo', tipo).eq('documento', documento).maybeSingle();
  if (error) throw error;

  if (tipo === 'corretor') {
    if (!data) return { erro: 'CPF não cadastrado. Peça à sua imobiliária para incluir você no portal.' };
    return {
      id: data.id, senha_hash: data.senha_hash, ativo: data.ativo,
      sessao: { tipo, documento, nome: data.nome, idcorretor: data.idcorretor_cv, imobiliaria: NOME_IMOBILIARIA },
    };
  }
  return {
    id: data?.id, senha_hash: data?.senha_hash, ativo: data?.ativo ?? true,
    sessao: { tipo, documento, nome: data?.nome || NOME_IMOBILIARIA, imobiliaria: NOME_IMOBILIARIA },
  };
}
