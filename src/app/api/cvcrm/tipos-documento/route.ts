import { NextResponse } from 'next/server';
import { cvcrmConfigurado, listarTiposDocumento } from '@/lib/cvcrm';
import { demoTiposDocumento } from '@/lib/cvcrm-demo';
import { erro, exigirSessao } from '../_util';


export async function GET() {
  const sessao = await exigirSessao();
  if (sessao instanceof Response) return sessao;
  if (!cvcrmConfigurado) return NextResponse.json({ demo: true, dados: demoTiposDocumento });
  try {
    return NextResponse.json({ demo: false, dados: await listarTiposDocumento() });
  } catch (e) {
    return erro(e);
  }
}
