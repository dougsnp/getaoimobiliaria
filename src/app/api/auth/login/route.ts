import { NextResponse } from 'next/server';
import { z } from 'zod';
import { conferirSenha, criarSessao } from '@/lib/sessao';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { erro } from '../../cvcrm/_util';
import { buscarConta, modoDemo } from '../_contas';

const schema = z.object({
  tipo: z.enum(['corretor', 'imobiliaria']),
  documento: z.string().transform((v) => v.replace(/\D/g, '')),
  senha: z.string().min(1),
});

export async function POST(req: Request) {
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ erro: 'Informe CPF e senha' }, { status: 400 });
  const { tipo, documento, senha } = p.data;
  const invalido = NextResponse.json({ erro: 'CPF ou senha incorretos' }, { status: 401 });

  try {
    const conta = await buscarConta(tipo, documento);
    if ('erro' in conta) return invalido;
    if (!modoDemo) {
      if (!conta.ativo || !conta.senha_hash || !conferirSenha(senha, conta.senha_hash)) return invalido;
      await supabaseAdmin!.from('portal_usuarios').update({ ultimo_acesso: new Date().toISOString() }).eq('id', conta.id!);
    }
    await criarSessao(conta.sessao);
    return NextResponse.json({ ok: true, sessao: conta.sessao });
  } catch (e) {
    return erro(e);
  }
}
