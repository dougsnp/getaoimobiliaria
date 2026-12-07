// Sessão do portal (corretor / imobiliária) em cookie assinado com HMAC.
// Só roda no servidor (rotas /api).
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'crypto';
import { cookies } from 'next/headers';

export type Sessao = {
  tipo: 'corretor' | 'imobiliaria';
  documento: string;
  nome: string;
  idcorretor?: number; // tipo corretor
  idimobiliaria?: number; // imobiliária do corretor ou da conta imobiliária
  imobiliaria?: string;
  demo?: boolean;
  exp: number;
};

const COOKIE = 'base_sessao';
const DURACAO_S = 60 * 60 * 12; // 12 horas

function segredo() {
  const s = process.env.SESSAO_SEGREDO;
  if (s && s.length >= 32) return s;
  if (process.env.NODE_ENV === 'production') throw new Error('Defina SESSAO_SEGREDO (32+ caracteres) no servidor');
  return 'dev-apenas-nao-use-em-producao-0123456789';
}

const b64 = (s: string) => Buffer.from(s).toString('base64url');
const assinar = (dados: string) => createHmac('sha256', segredo()).update(dados).digest('base64url');

export async function criarSessao(s: Omit<Sessao, 'exp'>) {
  const corpo = b64(JSON.stringify({ ...s, exp: Math.floor(Date.now() / 1000) + DURACAO_S }));
  (await cookies()).set(COOKIE, `${corpo}.${assinar(corpo)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: DURACAO_S,
  });
}

export async function lerSessao(): Promise<Sessao | null> {
  const valor = (await cookies()).get(COOKIE)?.value;
  if (!valor) return null;
  const [corpo, assinatura] = valor.split('.');
  if (!corpo || !assinatura) return null;
  const esperada = Buffer.from(assinar(corpo));
  const recebida = Buffer.from(assinatura);
  if (esperada.length !== recebida.length || !timingSafeEqual(esperada, recebida)) return null;
  try {
    const s = JSON.parse(Buffer.from(corpo, 'base64url').toString()) as Sessao;
    return s.exp > Date.now() / 1000 ? s : null;
  } catch {
    return null;
  }
}

export async function encerrarSessao() {
  (await cookies()).delete(COOKIE);
}

// ---------- Senhas (scrypt) ----------

export function hashSenha(senha: string) {
  const sal = randomBytes(16).toString('hex');
  return `${sal}:${scryptSync(senha, sal, 64).toString('hex')}`;
}

export function conferirSenha(senha: string, guardado: string) {
  const [sal, hash] = guardado.split(':');
  if (!sal || !hash) return false;
  const a = Buffer.from(hash, 'hex');
  const b = scryptSync(senha, sal, 64);
  return a.length === b.length && timingSafeEqual(a, b);
}
