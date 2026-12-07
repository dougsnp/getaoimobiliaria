import { NextResponse } from 'next/server';
import { cvcrmConfigurado, enviarDocumentoPreCadastro } from '@/lib/cvcrm';
import { erro, exigirSessao } from '../_util';

const TAMANHO_MAXIMO = 10 * 1024 * 1024; // 10 MB
const TIPOS_ACEITOS = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic'];

// Recebe o arquivo como multipart do navegador e repassa ao CV em base64.
export async function POST(req: Request) {
  const sessao = await exigirSessao();
  if (sessao instanceof Response) return sessao;
  const form = await req.formData().catch(() => null);
  const arquivo = form?.get('arquivo');
  const idprecadastro = Number(form?.get('idprecadastro'));
  const idtipo = Number(form?.get('idtipo'));

  if (!(arquivo instanceof File)) return NextResponse.json({ erro: 'Selecione um arquivo' }, { status: 400 });
  if (!Number.isInteger(idprecadastro) || idprecadastro <= 0) return NextResponse.json({ erro: 'Pré-cadastro inválido' }, { status: 400 });
  if (!Number.isInteger(idtipo) || idtipo <= 0) return NextResponse.json({ erro: 'Escolha o tipo do documento' }, { status: 400 });
  if (arquivo.size > TAMANHO_MAXIMO) return NextResponse.json({ erro: 'Arquivo maior que 10 MB' }, { status: 400 });
  if (arquivo.type && !TIPOS_ACEITOS.includes(arquivo.type)) {
    return NextResponse.json({ erro: 'Envie PDF ou foto (JPG, PNG, WEBP, HEIC)' }, { status: 400 });
  }

  if (!cvcrmConfigurado) return NextResponse.json({ demo: true, sucesso: true });
  try {
    const base64 = Buffer.from(await arquivo.arrayBuffer()).toString('base64');
    const r = await enviarDocumentoPreCadastro({ idprecadastro, idtipo, base64 });
    return NextResponse.json({ demo: false, ...r });
  } catch (e) {
    return erro(e);
  }
}
