import { NextResponse } from 'next/server';
import { z } from 'zod';
import { cvcrmConfigurado, cadastrarPreCadastro } from '@/lib/cvcrm';
import { erro, exigirSessao } from '../_util';

function cpfValido(cpf: string) {
  const d = cpf.replace(/\D/g, '');
  if (d.length !== 11 || /^(\d)\1+$/.test(d)) return false;
  for (const t of [9, 10]) {
    let soma = 0;
    for (let i = 0; i < t; i++) soma += Number(d[i]) * (t + 1 - i);
    if (((soma * 10) % 11) % 10 !== Number(d[t])) return false;
  }
  return true;
}

const moeda = z.string().regex(/^\d{1,3}(\.?\d{3})*(,\d{2})?$/, 'Use o formato 320000,00');

const schema = z.object({
  idempreendimento: z.number().int().positive(),
  idunidade: z.number().int().positive().optional(),
  nome: z.string().trim().min(3, 'Informe o nome completo'),
  cpf: z.string().refine(cpfValido, 'CPF inválido'),
  email: z.string().email('E-mail inválido').optional().or(z.literal('')),
  celular: z.string().optional(),
  dataNascimento: z.string().regex(/^\d{2}\/\d{2}\/\d{4}$/, 'Use DD/MM/AAAA').optional().or(z.literal('')),
  rendaFamiliar: moeda.optional().or(z.literal('')),
  valorAvaliacao: moeda,
  observacoes: z.string().max(2000).optional(),
});

export async function POST(req: Request) {
  const sessao = await exigirSessao('corretor');
  if (sessao instanceof Response) return sessao;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ erro: parsed.error.issues.map((i) => i.message).join('; ') }, { status: 400 });
  }
  const d = parsed.data;
  const limpo = {
    ...d,
    idcorretor: sessao.idcorretor!, // sempre o corretor logado, nunca o que vier do navegador
    email: d.email || undefined,
    dataNascimento: d.dataNascimento || undefined,
    rendaFamiliar: d.rendaFamiliar?.replace(/\./g, '') || undefined,
    valorAvaliacao: d.valorAvaliacao.replace(/\./g, ''),
  };

  if (!cvcrmConfigurado) {
    return NextResponse.json({ demo: true, sucesso: true, mensagem: 'Modo demonstração: nada foi enviado ao CV CRM.', idprecadastro: 999 });
  }
  try {
    return NextResponse.json({ demo: false, ...(await cadastrarPreCadastro(limpo)) });
  } catch (e) {
    return erro(e);
  }
}
