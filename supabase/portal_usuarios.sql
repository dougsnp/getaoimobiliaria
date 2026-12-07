-- Rode no SQL Editor do Supabase.
-- Contas do Portal do Corretor / Imobiliária. A senha é do Sistema BASE
-- (o CV CRM não permite validar a senha do painel dele pela API).
-- Corretores são cadastrados pela imobiliária no próprio portal, com o
-- código (idcorretor) de cada um no CV; o corretor cria a senha no 1º acesso.
create table if not exists public.portal_usuarios (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('corretor', 'imobiliaria')),
  documento text not null,              -- CPF só com números
  nome text not null,
  email text,
  idcorretor_cv integer,                -- quando tipo = corretor
  imobiliaria text,
  senha_hash text,                      -- nulo até o primeiro acesso
  ativo boolean not null default true,
  ultimo_acesso timestamptz,
  created_at timestamptz not null default now(),
  unique (tipo, documento)
);

-- Ninguém lê pelo navegador: só o servidor, com a service role.
alter table public.portal_usuarios enable row level security;
