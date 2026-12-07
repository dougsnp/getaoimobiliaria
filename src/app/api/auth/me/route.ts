import { NextResponse } from 'next/server';
import { lerSessao } from '@/lib/sessao';
import { cvcrmConfigurado } from '@/lib/cvcrm';

export async function GET() {
  const s = await lerSessao();
  return NextResponse.json({ sessao: s, demo: !cvcrmConfigurado });
}
