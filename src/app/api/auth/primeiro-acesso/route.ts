import { NextResponse } from 'next/server';
import { z } from 'zod';
import { criarSessao, hashSenha } from '@/lib/sessao';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { cvcrmConfigurado } from '@/lib/cvcrm';
import { erro } from '../../cvcrm/_util';
import { verificarNoCv } from '../_contas';

const schema = z.object({
  tipo: z.enum(['corretor', 'imobiliaria']),
  documento: z.string().transform((v) => v.replace(/\D/g, '')).refine((v) => v.length === 11, 'Informe um CPF válido'),
  senha: z.string().min(8, 'A senha precisa ter pelo menos 8 caracteres'),
});

// Primeiro acesso: confere no CV e cria a senha do Sistema BASE.
export async function POST(req: Request) {
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ erro: p.error.issues[0].message }, { status: 400 });
  const { tipo, documento, senha } = p.data;

  try {
    const dados = await verificarNoCv(tipo, documento);
    if ('erro' in dados) return NextResponse.json({ erro: dados.erro }, { status: 404 });

    if (cvcrmConfigurado) {
      if (!supabaseAdmin) return NextResponse.json({ erro: 'Servidor sem SUPABASE_SERVICE_ROLE_KEY configurada' }, { status: 503 });
      const { data: existente } = await supabaseAdmin.from('portal_usuarios').select('id').eq('tipo', tipo).eq('documento', documento).maybeSingle();
      if (existente) return NextResponse.json({ erro: 'Este CPF já tem acesso. Use "Entrar" ou peça para redefinir a senha.' }, { status: 409 });
      const { error } = await supabaseAdmin.from('portal_usuarios').insert({
        tipo, documento, nome: dados.nome,
        idcorretor_cv: dados.idcorretor ?? null,
        idimobiliaria_cv: dados.idimobiliaria ?? null,
        imobiliaria: dados.imobiliaria ?? null,
        senha_hash: hashSenha(senha),
      });
      if (error) throw error;
    }
    await criarSessao(dados);
    return NextResponse.json({ ok: true, sessao: dados });
  } catch (e) {
    return erro(e);
  }
}
