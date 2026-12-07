import { cvcrmConfigurado, buscarCorretorPorDocumento, buscarUsuarioImobiliariaPorDocumento } from '@/lib/cvcrm';
import type { Sessao } from '@/lib/sessao';

export type Tipo = 'corretor' | 'imobiliaria';

/** Confere no CV CRM que a pessoa existe e está ativa, e devolve os dados da sessão. */
export async function verificarNoCv(tipo: Tipo, documento: string): Promise<Omit<Sessao, 'exp'> | { erro: string }> {
  if (!cvcrmConfigurado) {
    return tipo === 'corretor'
      ? { tipo, documento, nome: 'Corretor Demonstração', idcorretor: 0, idimobiliaria: 0, imobiliaria: 'Imobiliária Demo', demo: true }
      : { tipo, documento, nome: 'Imobiliária Demonstração', idimobiliaria: 0, imobiliaria: 'Imobiliária Demo', demo: true };
  }
  if (tipo === 'corretor') {
    const c = await buscarCorretorPorDocumento(documento);
    if (!c) return { erro: 'CPF não encontrado como corretor no CV CRM. Peça à sua imobiliária para cadastrar você.' };
    if (c.ativo === false) return { erro: 'Seu acesso de corretor está inativo no CV CRM.' };
    return { tipo, documento, nome: c.nome, idcorretor: c.id, idimobiliaria: c.idimobiliaria, imobiliaria: c.imobiliaria };
  }
  const u = await buscarUsuarioImobiliariaPorDocumento(documento);
  if (!u) return { erro: 'CPF não encontrado como usuário de imobiliária no CV CRM.' };
  return { tipo, documento, nome: u.nome, idimobiliaria: u.idimobiliaria, imobiliaria: u.imobiliaria };
}
