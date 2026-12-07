import { NextResponse } from 'next/server';
import { cvcrmConfigurado, mapaDisponibilidade, type Unidade } from '@/lib/cvcrm';
import { demoUnidades } from '@/lib/cvcrm-demo';
import { erro, exigirSessao } from '../../_util';

// Cache curto em memória para respeitar o limite de 200 req/min do CV
// quando vários corretores abrem o mesmo espelho ao mesmo tempo.
const CACHE_MS = 60_000;
const cache = new Map<number, { em: number; dados: Unidade[] }>();

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const sessao = await exigirSessao();
  if (sessao instanceof Response) return sessao;
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ erro: 'Empreendimento inválido' }, { status: 400 });
  if (!cvcrmConfigurado) return NextResponse.json({ demo: true, atualizadoEm: new Date().toISOString(), dados: demoUnidades(id) });

  const forcar = new URL(req.url).searchParams.get('atualizar') === '1';
  const c = cache.get(id);
  if (c && !forcar && Date.now() - c.em < CACHE_MS) {
    return NextResponse.json({ demo: false, atualizadoEm: new Date(c.em).toISOString(), dados: c.dados });
  }
  try {
    const dados = await mapaDisponibilidade(id);
    const em = Date.now();
    cache.set(id, { em, dados });
    return NextResponse.json({ demo: false, atualizadoEm: new Date(em).toISOString(), dados });
  } catch (e) {
    return erro(e);
  }
}
