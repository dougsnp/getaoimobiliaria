import { NextResponse } from 'next/server';
import { z } from 'zod';
import { criarSessao, hashSenha } from '@/lib/sessao';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { erro } from '../../cvcrm/_util';
import { buscarConta, modoDemo, NOME_IMOBILIARIA } from '../_contas';

const schema = z.object({
  tipo: z.enum(['corretor', 'imobiliaria']),
  documento: z.string().transform((v) => v.replace(/\D/g, '')).refine((v) => v.length === 11, 'Informe um CPF válido'),
  senha: z.string().min(8, 'A senha precisa ter pelo menos 8 caracteres'),
});

// Primeiro acesso: só para quem já está autorizado e ainda não tem senha.
export async function POST(req: Request) {
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ erro: p.error.issues[0].message }, { status: 400 });
  const { tipo, documento, senha } = p.data;

  try {
    const conta = await buscarConta(tipo, documento);
    if ('erro' in conta) return NextResponse.json({ erro: conta.erro }, { status: 404 });
    if (!conta.ativo) return NextResponse.json({ erro: 'Acesso desativado pela imobiliária.' }, { status: 403 });
    if (conta.senha_hash) return NextResponse.json({ erro: 'Este CPF já tem senha. Use "Entrar".' }, { status: 409 });

    if (!modoDemo) {
      const senha_hash = hashSenha(senha);
      const { error } = conta.id
        ? await supabaseAdmin!.from('portal_usuarios').update({ senha_hash, ultimo_acesso: new Date().toISOString() }).eq('id', conta.id)
        : await supabaseAdmin!.from('portal_usuarios').insert({ tipo, documento, nome: NOME_IMOBILIARIA, imobiliaria: NOME_IMOBILIARIA, senha_hash });
      if (error) throw error;
    }
    await criarSessao(conta.sessao);
    return NextResponse.json({ ok: true, sessao: conta.sessao });
  } catch (e) {
    return erro(e);
  }
}
