import { NextResponse } from 'next/server';
import { cvcrmConfigurado, listarEmpreendimentos } from '@/lib/cvcrm';
import { demoEmpreendimentos } from '@/lib/cvcrm-demo';
import { erro, exigirSessao } from '../_util';


export async function GET() {
  const sessao = await exigirSessao();
  if (sessao instanceof Response) return sessao;
  if (!cvcrmConfigurado) return NextResponse.json({ demo: true, dados: demoEmpreendimentos });
  try {
    return NextResponse.json({ demo: false, dados: await listarEmpreendimentos() });
  } catch (e) {
    return erro(e);
  }
}
