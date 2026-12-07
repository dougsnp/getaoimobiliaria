import { NextResponse } from 'next/server';
import { z } from 'zod';
import { conferirSenha, criarSessao } from '@/lib/sessao';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { cvcrmConfigurado } from '@/lib/cvcrm';
import { erro } from '../../cvcrm/_util';
import { verificarNoCv } from '../_contas';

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
    if (!cvcrmConfigurado) {
      const dados = await verificarNoCv(tipo, documento);
      if ('erro' in dados) return invalido;
      await criarSessao(dados);
      return NextResponse.json({ ok: true, sessao: dados });
    }
    if (!supabaseAdmin) return NextResponse.json({ erro: 'Servidor sem SUPABASE_SERVICE_ROLE_KEY configurada' }, { status: 503 });

    const { data: conta } = await supabaseAdmin.from('portal_usuarios').select('id, senha_hash, ativo').eq('tipo', tipo).eq('documento', documento).maybeSingle();
    if (!conta || !conta.ativo || !conferirSenha(senha, conta.senha_hash)) return invalido;

    // Confere de novo no CV a cada login: corretor desligado perde o acesso na hora.
    const dados = await verificarNoCv(tipo, documento);
    if ('erro' in dados) return NextResponse.json({ erro: dados.erro }, { status: 403 });

    await supabaseAdmin.from('portal_usuarios').update({ ultimo_acesso: new Date().toISOString(), nome: dados.nome, idcorretor_cv: dados.idcorretor ?? null, idimobiliaria_cv: dados.idimobiliaria ?? null }).eq('id', conta.id);
    await criarSessao(dados);
    return NextResponse.json({ ok: true, sessao: dados });
  } catch (e) {
    return erro(e);
  }
}
