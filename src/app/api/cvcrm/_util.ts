import { NextResponse } from 'next/server';
import { CvcrmError } from '@/lib/cvcrm';

export function erro(e: unknown) {
  if (e instanceof CvcrmError) {
    console.error('[cvcrm]', e.status, e.message, e.detalhe);
    return NextResponse.json({ erro: e.message }, { status: e.status >= 500 ? 502 : e.status });
  }
  console.error('[cvcrm]', e);
  return NextResponse.json({ erro: 'Erro inesperado ao falar com o CV CRM' }, { status: 500 });
}

import { lerSessao, type Sessao } from '@/lib/sessao';

/** Devolve a sessão ou uma resposta 401 pronta. */
export async function exigirSessao(tipo?: Sessao['tipo']): Promise<Sessao | NextResponse> {
  const s = await lerSessao();
  if (!s) return NextResponse.json({ erro: 'Faça login para continuar' }, { status: 401 });
  if (tipo && s.tipo !== tipo) return NextResponse.json({ erro: 'Acesso não permitido para este perfil' }, { status: 403 });
  return s;
}
