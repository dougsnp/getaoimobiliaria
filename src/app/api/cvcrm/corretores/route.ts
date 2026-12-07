import { NextResponse } from 'next/server';
import { z } from 'zod';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { erro, exigirSessao } from '../_util';
import { modoDemo, NOME_IMOBILIARIA } from '../../auth/_contas';

// Corretores da imobiliária, cadastrados no próprio portal (o CV não precisa
// liberar a consulta de corretores para o token).

const demo = [
  { id: 'demo-1', nome: 'Ana Corretora (demo)', documento: '00000000000', idcorretor_cv: 101, ativo: true, primeiro_acesso_feito: true },
  { id: 'demo-2', nome: 'Bruno Corretor (demo)', documento: '11111111111', idcorretor_cv: 102, ativo: true, primeiro_acesso_feito: false },
];

export async function GET() {
  const s = await exigirSessao('imobiliaria');
  if (s instanceof Response) return s;
  if (modoDemo) return NextResponse.json({ demo: true, dados: demo });
  try {
    const { data, error } = await supabaseAdmin!.from('portal_usuarios')
      .select('id, nome, documento, email, idcorretor_cv, ativo, senha_hash, ultimo_acesso')
      .eq('tipo', 'corretor').order('nome');
    if (error) throw error;
    return NextResponse.json({
      demo: false,
      dados: data.map(({ senha_hash, ...c }) => ({ ...c, primeiro_acesso_feito: Boolean(senha_hash) })),
    });
  } catch (e) {
    return erro(e);
  }
}

function cpfValido(cpf: string) {
  if (cpf.length !== 11 || /^(\d)\1+$/.test(cpf)) return false;
  for (const t of [9, 10]) {
    let soma = 0;
    for (let i = 0; i < t; i++) soma += Number(cpf[i]) * (t + 1 - i);
    if (((soma * 10) % 11) % 10 !== Number(cpf[t])) return false;
  }
  return true;
}

const novo = z.object({
  nome: z.string().trim().min(3, 'Informe o nome do corretor'),
  documento: z.string().transform((v) => v.replace(/\D/g, '')).refine(cpfValido, 'CPF inválido'),
  email: z.string().email('E-mail inválido').optional().or(z.literal('')),
  idcorretor_cv: z.coerce.number().int().positive('Informe o código do corretor no CV'),
});

export async function POST(req: Request) {
  const s = await exigirSessao('imobiliaria');
  if (s instanceof Response) return s;
  const p = novo.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ erro: p.error.issues.map((i) => i.message).join('; ') }, { status: 400 });
  if (modoDemo) return NextResponse.json({ demo: true, ok: true });
  try {
    const { error } = await supabaseAdmin!.from('portal_usuarios').insert({
      tipo: 'corretor', ...p.data, email: p.data.email || null, imobiliaria: NOME_IMOBILIARIA,
    });
    if (error?.code === '23505') return NextResponse.json({ erro: 'Este CPF já está cadastrado' }, { status: 409 });
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (e) {
    return erro(e);
  }
}

// Ativa/desativa ou zera a senha (para o corretor criar outra).
const alteracao = z.object({ id: z.string().uuid(), ativo: z.boolean().optional(), resetarSenha: z.boolean().optional() });

export async function PATCH(req: Request) {
  const s = await exigirSessao('imobiliaria');
  if (s instanceof Response) return s;
  const p = alteracao.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ erro: 'Dados inválidos' }, { status: 400 });
  if (modoDemo) return NextResponse.json({ demo: true, ok: true });
  const mudancas: Record<string, unknown> = {};
  if (p.data.ativo !== undefined) mudancas.ativo = p.data.ativo;
  if (p.data.resetarSenha) mudancas.senha_hash = null;
  try {
    const { error } = await supabaseAdmin!.from('portal_usuarios').update(mudancas).eq('id', p.data.id).eq('tipo', 'corretor');
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (e) {
    return erro(e);
  }
}
