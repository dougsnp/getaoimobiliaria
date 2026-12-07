/**
 * Cliente da API do CV CRM (https://desenvolvedor.cvcrm.com.br).
 *
 * Roda SOMENTE no servidor: o token dá acesso administrativo ao CV e nunca
 * pode ir para o navegador. Configure no .env (ou na Vercel):
 *
 *   CVCRM_SUBDOMINIO=suaempresa   -> https://suaempresa.cvcrm.com.br/api
 *   CVCRM_EMAIL=integracao@suaempresa.com.br
 *   CVCRM_TOKEN=...
 *
 * Sem essas variáveis o portal funciona em "modo demonstração", com dados
 * fictícios, para dar para testar as telas antes de ligar o CV de verdade.
 */

const SUBDOMINIO = process.env.CVCRM_SUBDOMINIO?.trim();
const EMAIL = process.env.CVCRM_EMAIL?.trim();
const TOKEN = process.env.CVCRM_TOKEN?.trim();

export const cvcrmConfigurado = Boolean(SUBDOMINIO && EMAIL && TOKEN);

function baseUrl() {
  // Aceita "suaempresa" ou "suaempresa.cvcrm.com.br"
  const sub = (SUBDOMINIO || '').replace(/\.cvcrm\.com\.br.*$/i, '').replace(/^https?:\/\//, '');
  return `https://${sub}.cvcrm.com.br/api`;
}

export class CvcrmError extends Error {
  constructor(message: string, public status: number, public detalhe?: unknown) {
    super(message);
  }
}

async function cvFetch<T>(path: string, init: { method?: string; query?: Record<string, string | number | undefined>; body?: unknown } = {}): Promise<T> {
  if (!cvcrmConfigurado) throw new CvcrmError('CV CRM não configurado', 503);

  const url = new URL(baseUrl() + path);
  for (const [k, v] of Object.entries(init.query || {})) {
    if (v !== undefined && v !== '') url.searchParams.set(k, String(v));
  }

  const res = await fetch(url, {
    method: init.method || 'GET',
    headers: {
      email: EMAIL!,
      token: TOKEN!,
      Accept: 'application/json',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
    cache: 'no-store',
  });

  const texto = await res.text();
  let dados: any = null;
  try {
    dados = texto ? JSON.parse(texto) : null;
  } catch {
    dados = texto;
  }

  if (!res.ok) {
    const msg =
      res.status === 401 ? 'E-mail ou token do CV CRM inválido'
      : res.status === 403 ? 'O usuário de integração não tem permissão para este recurso no CV CRM'
      : res.status === 429 ? 'Limite de 200 requisições por minuto do CV CRM atingido, tente de novo em instantes'
      : dados?.error || dados?.mensagem || `Erro ${res.status} no CV CRM`;
    throw new CvcrmError(msg, res.status, dados);
  }
  return dados as T;
}

// ---------- Tipos simplificados usados pelo portal ----------

export type Empreendimento = {
  id: number;
  nome: string;
  cidade?: string;
  estado?: string;
  unidadesDisponiveis?: number;
  foto?: string;
};

export type Unidade = {
  id: number;
  unidade: string;
  bloco: string; // no loteamento costuma ser a quadra
  etapa: string;
  situacao: string;
  motivoBloqueio?: string;
};

export type Corretor = { id: number; nome: string; email?: string; documento?: string; imobiliaria?: string; idimobiliaria?: number; ativo?: boolean };

export type TipoDocumento = { id: number; nome: string; obrigatorio: boolean };

// ---------- Empreendimentos e espelho ----------

export async function listarEmpreendimentos(): Promise<Empreendimento[]> {
  const dados = await cvFetch<any[]>('/v1/cadastros/empreendimentos');
  return (Array.isArray(dados) ? dados : []).map((e) => ({
    id: Number(e.idempreendimento),
    nome: e.nome,
    cidade: e.cidade,
    estado: e.estado,
    unidadesDisponiveis: e.unidades_disponiveis != null ? Number(e.unidades_disponiveis) : undefined,
    foto: e.foto_listagem || e.foto || undefined,
  }));
}

/** Mapa de disponibilidade (espelho de vendas) de um empreendimento, todas as páginas. */
export async function mapaDisponibilidade(idEmpreendimento: number): Promise<Unidade[]> {
  const unidades: Unidade[] = [];
  let pag = 1;
  for (;;) {
    const r = await cvFetch<any>(`/v1/comercial/mapadisponibilidade/${idEmpreendimento}`, {
      query: { pag, limitePagina: 500 },
    });
    for (const u of r?.dados || []) {
      unidades.push({
        id: Number(u.idunidade),
        unidade: String(u.unidade ?? ''),
        bloco: String(u.bloco ?? ''),
        etapa: String(u.etapa ?? ''),
        situacao: String(u.situacao ?? ''),
        motivoBloqueio: u.motivo_bloqueio || undefined,
      });
    }
    const total = Number(r?.paginacao?.total_de_paginas || 1);
    if (pag >= total || pag >= 50) break;
    pag++;
  }
  return unidades;
}

// ---------- Cliente (pré-cadastro) ----------

export type NovoCliente = {
  idcorretor: number;
  idempreendimento: number;
  idunidade?: number;
  nome: string;
  cpf: string;
  email?: string;
  celular?: string;
  dataNascimento?: string; // DD/MM/AAAA
  rendaFamiliar?: string; // "5000,00"
  valorAvaliacao: string; // "320000,00"
  observacoes?: string;
};

export async function cadastrarPreCadastro(c: NovoCliente) {
  const r = await cvFetch<any>('/v1/comercial/precadastro', {
    method: 'POST',
    body: {
      idcorretor: c.idcorretor,
      idempreendimento: c.idempreendimento,
      idunidade: c.idunidade,
      valor_avaliacao: c.valorAvaliacao,
      observacoes: c.observacoes,
      pessoa: {
        documento_tipo: 'cpf',
        documento: c.cpf.replace(/\D/g, ''),
        nome: c.nome,
        email: c.email,
        email_confirmacao: c.email,
        celular: c.celular,
        data_nasc: c.dataNascimento,
        renda_familiar: c.rendaFamiliar,
      },
    },
  });
  // A documentação só promete { sucesso, mensagem }. Se o CV devolver o id,
  // aproveitamos para já ligar os documentos ao pré-cadastro.
  const id = r?.idprecadastro ?? r?.dados?.idprecadastro ?? r?.id ?? extrairNumero(r?.mensagem);
  return { sucesso: r?.sucesso !== false, mensagem: r?.mensagem as string | undefined, idprecadastro: id ? Number(id) : undefined };
}

function extrairNumero(msg?: string) {
  const m = typeof msg === 'string' ? msg.match(/(?:pr[ée]-?cadastro|id)\D{0,10}(\d+)/i) : null;
  return m?.[1];
}

// ---------- Documentos ----------

export async function listarTiposDocumento(): Promise<TipoDocumento[]> {
  const r = await cvFetch<any>('/v1/configuracoes/tipos-arquivos', {
    query: { funcionalidade: 'reservas/pre_cadastro', registros_por_pagina: 200 },
  });
  const tipos: TipoDocumento[] = [];
  for (const grupo of r?.dados || []) {
    for (const t of grupo?.tipos || []) {
      if (t?.visivel === 'N') continue;
      tipos.push({ id: Number(t.idtipo), nome: t.nome, obrigatorio: t.obrigatorio === 'S' });
    }
  }
  return tipos;
}

export async function enviarDocumentoPreCadastro(p: { idprecadastro: number; idtipo: number; base64: string }) {
  return cvFetch<{ sucesso: boolean; aviso?: string }>('/v1/comercial/precadastro/documentos', {
    method: 'POST',
    body: { idprecadastro: p.idprecadastro, idtipo: p.idtipo, documento_base64: p.base64 },
  });
}
