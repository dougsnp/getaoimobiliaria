import { NextResponse } from 'next/server';
import { cvcrmConfigurado, listarEmpreendimentos, type Empreendimento } from '@/lib/cvcrm';
import { demoEmpreendimentos } from '@/lib/cvcrm-demo';
import { erro, exigirSessao } from '../_util';

// PORTAL_EMPREENDIMENTOS="123:Loteamento X,456:Loteamento Y" define a lista sem
// precisar da permissão de consultar empreendimentos no CV.
function daConfiguracao(): Empreendimento[] | null {
  const v = process.env.PORTAL_EMPREENDIMENTOS?.trim();
  if (!v) return null;
  return v.split(',').map((item) => {
    const [id, ...nome] = item.split(':');
    return { id: Number(id.trim()), nome: nome.join(':').trim() || `Empreendimento ${id.trim()}` };
  }).filter((e) => Number.isInteger(e.id) && e.id > 0);
}

export async function GET() {
  const sessao = await exigirSessao();
  if (sessao instanceof Response) return sessao;
  if (!cvcrmConfigurado) return NextResponse.json({ demo: true, dados: demoEmpreendimentos });
  const fixos = daConfiguracao();
  if (fixos) return NextResponse.json({ demo: false, dados: fixos });
  try {
    return NextResponse.json({ demo: false, dados: await listarEmpreendimentos() });
  } catch (e) {
    return erro(e);
  }
}
