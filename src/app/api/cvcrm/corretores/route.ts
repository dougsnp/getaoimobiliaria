import { NextResponse } from 'next/server';
import { cvcrmConfigurado, listarCorretoresDaImobiliaria, type Corretor } from '@/lib/cvcrm';
import { erro, exigirSessao } from '../_util';

const CACHE_MS = 5 * 60_000;
const cache = new Map<number, { em: number; dados: Corretor[] }>();

// Corretores da imobiliária logada.
export async function GET() {
  const sessao = await exigirSessao('imobiliaria');
  if (sessao instanceof Response) return sessao;
  if (!cvcrmConfigurado) {
    return NextResponse.json({ demo: true, dados: [
      { id: 1, nome: 'Ana Corretora (demo)', email: 'ana@exemplo.com' },
      { id: 2, nome: 'Bruno Corretor (demo)', email: 'bruno@exemplo.com' },
    ] });
  }
  const id = sessao.idimobiliaria!;
  const c = cache.get(id);
  if (c && Date.now() - c.em < CACHE_MS) return NextResponse.json({ demo: false, dados: c.dados });
  try {
    const dados = await listarCorretoresDaImobiliaria(id);
    cache.set(id, { em: Date.now(), dados });
    return NextResponse.json({ demo: false, dados });
  } catch (e) {
    return erro(e);
  }
}
