import { NextResponse } from 'next/server';
import { lerSessao } from '@/lib/sessao';
import { modoDemo } from '../_contas';

export async function GET() {
  const s = await lerSessao();
  return NextResponse.json({ sessao: s, demo: modoDemo });
}
