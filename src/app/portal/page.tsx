'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Building2, FileUp, Grid3x3, Loader2, LogOut, RefreshCw, UserPlus, CheckCircle2, AlertTriangle, Users } from 'lucide-react';

type Empreendimento = { id: number; nome: string; cidade?: string; estado?: string; unidadesDisponiveis?: number };
type Unidade = { id: number; unidade: string; bloco: string; etapa: string; situacao: string; motivoBloqueio?: string };
type Corretor = { id: number; nome: string; email?: string; documento?: string; imobiliaria?: string };
type Sessao = { tipo: 'corretor' | 'imobiliaria'; nome: string; imobiliaria?: string; demo?: boolean };
type TipoDocumento = { id: number; nome: string; obrigatorio: boolean };
type Cliente = { idprecadastro?: number; nome: string; cpf: string; empreendimento: string; unidade?: string; em: string };

const CHAVE_CLIENTES = 'cvcrm:clientes';

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, init);
  if (r.status === 401 && typeof window !== 'undefined') window.location.href = '/';
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.erro || `Erro ${r.status}`);
  return j as T;
}

function corDaSituacao(s: string) {
  const t = s.toLowerCase();
  if (t.includes('dispon')) return 'bg-emerald-500 hover:bg-emerald-600 text-white';
  if (t.includes('reserv')) return 'bg-amber-400 text-gray-900';
  if (t.includes('vend')) return 'bg-rose-500 text-white';
  if (t.includes('bloq')) return 'bg-gray-400 text-white';
  return 'bg-sky-400 text-white';
}

const mascaraCpf = (v: string) =>
  v.replace(/\D/g, '').slice(0, 11).replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2');

export default function PortalPage() {
  const router = useRouter();
  const [demo, setDemo] = useState<boolean | null>(null);
  const [sessao, setSessao] = useState<Sessao | null>(null);
  const [aba, setAba] = useState('lotes');

  const [empreendimentos, setEmpreendimentos] = useState<Empreendimento[]>([]);
  const [idEmp, setIdEmp] = useState<string>('');
  const [unidades, setUnidades] = useState<Unidade[]>([]);
  const [atualizadoEm, setAtualizadoEm] = useState<string>('');
  const [carregandoEspelho, setCarregandoEspelho] = useState(false);
  const [erroEspelho, setErroEspelho] = useState('');
  const [loteEscolhido, setLoteEscolhido] = useState<Unidade | null>(null);

  const [clientes, setClientes] = useState<Cliente[]>([]);

  useEffect(() => {
    fetch('/api/auth/me').then((r) => r.json()).then((j) => {
      if (!j.sessao) return router.replace('/');
      setSessao(j.sessao);
      setDemo(Boolean(j.demo));
    }).catch(() => router.replace('/'));
  }, [router]);

  useEffect(() => {
    if (!sessao) return;
    setClientes(JSON.parse(localStorage.getItem(CHAVE_CLIENTES) || '[]'));
    api<{ dados: Empreendimento[] }>('/api/cvcrm/empreendimentos')
      .then((r) => {
        setEmpreendimentos(r.dados);
        if (r.dados[0]) setIdEmp(String(r.dados[0].id));
      })
      .catch((e) => setErroEspelho(e.message));
  }, [sessao]);

  const carregarEspelho = useCallback(async (forcar = false) => {
    if (!idEmp) return;
    setCarregandoEspelho(true);
    setErroEspelho('');
    try {
      const r = await api<{ dados: Unidade[]; atualizadoEm: string }>(`/api/cvcrm/espelho/${idEmp}${forcar ? '?atualizar=1' : ''}`);
      setUnidades(r.dados);
      setAtualizadoEm(r.atualizadoEm);
    } catch (e: any) {
      setErroEspelho(e.message);
      setUnidades([]);
    } finally {
      setCarregandoEspelho(false);
    }
  }, [idEmp]);

  useEffect(() => {
    carregarEspelho();
  }, [carregarEspelho]);

  const porQuadra = useMemo(() => {
    const m = new Map<string, Unidade[]>();
    for (const u of unidades) {
      const k = [u.etapa, u.bloco].filter(Boolean).join(' · ') || 'Unidades';
      m.set(k, [...(m.get(k) || []), u]);
    }
    return [...m.entries()];
  }, [unidades]);

  const resumo = useMemo(() => {
    const r: Record<string, number> = {};
    for (const u of unidades) r[u.situacao || 'Sem situação'] = (r[u.situacao || 'Sem situação'] || 0) + 1;
    return Object.entries(r).sort((a, b) => b[1] - a[1]);
  }, [unidades]);

  const empAtual = empreendimentos.find((e) => String(e.id) === idEmp);

  const salvarCliente = (c: Cliente) => {
    const lista = [c, ...clientes].slice(0, 50);
    setClientes(lista);
    localStorage.setItem(CHAVE_CLIENTES, JSON.stringify(lista));
  };

  const sair = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    localStorage.removeItem(CHAVE_CLIENTES);
    router.replace('/');
  };

  if (!sessao) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-gray-400" /></div>;
  }
  const ehCorretor = sessao.tipo === 'corretor';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-gray-900 dark:via-blue-950 dark:to-indigo-950">
      <header className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border-b border-gray-200 dark:border-gray-700 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl">
              <Building2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100">{ehCorretor ? 'Portal do Corretor' : 'Portal da Imobiliária'}</h1>
              <p className="text-sm text-gray-500 dark:text-gray-400">Lotes, clientes e documentos direto no CV CRM</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{sessao.nome}</p>
              {sessao.imobiliaria && <p className="text-xs text-gray-500">{sessao.imobiliaria}</p>}
            </div>
            <Button variant="outline" size="sm" onClick={sair} className="gap-2"><LogOut className="w-4 h-4" />Sair</Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4">
        {demo && (
          <div className="p-3 rounded-xl border-2 border-amber-400 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-200 text-sm flex gap-2 items-start">
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
            <span><strong>Modo demonstração:</strong> o CV CRM ainda não foi configurado no servidor (CVCRM_SUBDOMINIO, CVCRM_EMAIL, CVCRM_TOKEN). Os dados abaixo são fictícios e nada é enviado ao CV.</span>
          </div>
        )}

        {(
          <Tabs value={aba} onValueChange={setAba}>
            <TabsList className="grid grid-cols-3 w-full sm:w-auto">
              <TabsTrigger value="lotes" className="gap-2"><Grid3x3 className="w-4 h-4" />Lotes</TabsTrigger>
              {ehCorretor ? (
                <TabsTrigger value="cliente" className="gap-2"><UserPlus className="w-4 h-4" />Novo cliente</TabsTrigger>
              ) : (
                <TabsTrigger value="corretores" className="gap-2"><Users className="w-4 h-4" />Corretores</TabsTrigger>
              )}
              <TabsTrigger value="documentos" className="gap-2"><FileUp className="w-4 h-4" />Documentos</TabsTrigger>
            </TabsList>

            <TabsContent value="lotes">
              <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-4 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
                  <div className="flex-1 space-y-1">
                    <Label>Empreendimento</Label>
                    <Select value={idEmp} onValueChange={setIdEmp}>
                      <SelectTrigger><SelectValue placeholder="Escolha o empreendimento" /></SelectTrigger>
                      <SelectContent>
                        {empreendimentos.map((e) => (
                          <SelectItem key={e.id} value={String(e.id)}>{e.nome}{e.cidade ? ` · ${e.cidade}` : ''}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button variant="outline" onClick={() => carregarEspelho(true)} disabled={carregandoEspelho} className="gap-2">
                    {carregandoEspelho ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}Atualizar
                  </Button>
                </div>

                {erroEspelho && <p className="text-sm text-rose-600">{erroEspelho}</p>}

                {resumo.length > 0 && (
                  <div className="flex flex-wrap gap-2 text-sm">
                    {resumo.map(([s, n]) => (
                      <span key={s} className={`px-3 py-1 rounded-full font-medium ${corDaSituacao(s)}`}>{s}: {n}</span>
                    ))}
                    {atualizadoEm && <span className="text-gray-500 self-center ml-auto text-xs">Atualizado às {new Date(atualizadoEm).toLocaleTimeString('pt-BR')}</span>}
                  </div>
                )}

                {porQuadra.map(([quadra, lista]) => (
                  <div key={quadra}>
                    <h3 className="font-semibold text-gray-700 dark:text-gray-300 mb-2">{quadra}</h3>
                    <div className="grid grid-cols-4 sm:grid-cols-8 lg:grid-cols-12 gap-2">
                      {lista.map((u) => {
                        const livre = u.situacao.toLowerCase().includes('dispon');
                        return (
                          <button
                            key={u.id}
                            title={`${u.unidade} · ${u.situacao}${u.motivoBloqueio ? ` (${u.motivoBloqueio})` : ''}`}
                            disabled={!livre || !ehCorretor}
                            onClick={() => { setLoteEscolhido(u); setAba('cliente'); }}
                            className={`rounded-lg px-1 py-2 text-xs font-semibold transition ${corDaSituacao(u.situacao)} ${livre && ehCorretor ? 'cursor-pointer ring-offset-2 hover:ring-2 ring-emerald-500' : 'opacity-80 cursor-not-allowed'}`}
                          >
                            {u.unidade.replace(/^lote\s*/i, '')}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
                {!carregandoEspelho && !erroEspelho && unidades.length === 0 && idEmp && (
                  <p className="text-sm text-gray-500">Nenhuma unidade encontrada neste empreendimento.</p>
                )}
                {unidades.length > 0 && ehCorretor && <p className="text-xs text-gray-500">Clique num lote disponível para cadastrar o cliente já com o lote escolhido.</p>}
              </div>
            </TabsContent>

            <TabsContent value="cliente">
              <NovoClienteForm
                empreendimentos={empreendimentos}
                idEmpInicial={idEmp}
                lote={loteEscolhido}
                limparLote={() => setLoteEscolhido(null)}
                onCriado={(c) => { salvarCliente(c); setAba('documentos'); }}
              />
            </TabsContent>

            <TabsContent value="corretores">
              <MeusCorretores />
            </TabsContent>

            <TabsContent value="documentos">
              <Documentos clientes={clientes} />
            </TabsContent>
          </Tabs>
        )}
        {empAtual && aba === 'lotes' && empAtual.unidadesDisponiveis != null && !demo && (
          <p className="text-xs text-gray-500">O CV informa {empAtual.unidadesDisponiveis} unidades disponíveis em {empAtual.nome}.</p>
        )}
      </main>
    </div>
  );
}

function NovoClienteForm({
  empreendimentos, idEmpInicial, lote, limparLote, onCriado,
}: {
  empreendimentos: Empreendimento[]; idEmpInicial: string; lote: Unidade | null; limparLote: () => void; onCriado: (c: Cliente) => void;
}) {
  const vazio = { nome: '', cpf: '', email: '', celular: '', dataNascimento: '', rendaFamiliar: '', valorAvaliacao: '', observacoes: '' };
  const [f, setF] = useState(vazio);
  const [idEmp, setIdEmp] = useState(idEmpInicial);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const [ok, setOk] = useState('');

  useEffect(() => { if (lote || !idEmp) setIdEmp(idEmpInicial); }, [idEmpInicial, lote]); // eslint-disable-line react-hooks/exhaustive-deps

  const campo = (k: keyof typeof vazio) => ({
    value: f[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setF({ ...f, [k]: k === 'cpf' ? mascaraCpf(e.target.value) : e.target.value }),
  });

  const enviar = async () => {
    setEnviando(true);
    setErro('');
    setOk('');
    try {
      const r = await api<{ sucesso: boolean; mensagem?: string; idprecadastro?: number }>('/api/cvcrm/clientes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...f,
          idempreendimento: Number(idEmp),
          idunidade: lote?.id,
        }),
      });
      setOk(r.mensagem || 'Cliente cadastrado no CV CRM.');
      onCriado({
        idprecadastro: r.idprecadastro,
        nome: f.nome,
        cpf: f.cpf,
        empreendimento: empreendimentos.find((e) => String(e.id) === idEmp)?.nome || '',
        unidade: lote ? `${lote.bloco} ${lote.unidade}` : undefined,
        em: new Date().toISOString(),
      });
      setF(vazio);
      limparLote();
    } catch (e: any) {
      setErro(e.message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-4 sm:p-6 space-y-4">
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-1 sm:col-span-2">
          <Label>Empreendimento</Label>
          <Select value={idEmp} onValueChange={(v) => { setIdEmp(v); limparLote(); }}>
            <SelectTrigger><SelectValue placeholder="Escolha o empreendimento" /></SelectTrigger>
            <SelectContent>
              {empreendimentos.map((e) => <SelectItem key={e.id} value={String(e.id)}>{e.nome}</SelectItem>)}
            </SelectContent>
          </Select>
          {lote ? (
            <p className="text-sm text-emerald-700 dark:text-emerald-400">Lote escolhido: <strong>{lote.bloco} · {lote.unidade}</strong> <button className="underline ml-2 text-gray-500" onClick={limparLote}>remover</button></p>
          ) : (
            <p className="text-xs text-gray-500">Opcional: escolha um lote na aba Lotes para já vincular ao cliente.</p>
          )}
        </div>
        <div className="space-y-1 sm:col-span-2"><Label>Nome completo *</Label><Input {...campo('nome')} /></div>
        <div className="space-y-1"><Label>CPF *</Label><Input inputMode="numeric" placeholder="000.000.000-00" {...campo('cpf')} /></div>
        <div className="space-y-1"><Label>Data de nascimento</Label><Input placeholder="DD/MM/AAAA" {...campo('dataNascimento')} /></div>
        <div className="space-y-1"><Label>Celular</Label><Input inputMode="tel" placeholder="(00) 00000-0000" {...campo('celular')} /></div>
        <div className="space-y-1"><Label>E-mail</Label><Input type="email" {...campo('email')} /></div>
        <div className="space-y-1"><Label>Renda familiar (R$)</Label><Input inputMode="decimal" placeholder="5000,00" {...campo('rendaFamiliar')} /></div>
        <div className="space-y-1"><Label>Valor de avaliação (R$) *</Label><Input inputMode="decimal" placeholder="320000,00" {...campo('valorAvaliacao')} /></div>
        <div className="space-y-1 sm:col-span-2"><Label>Observações</Label><Textarea rows={3} {...campo('observacoes')} /></div>
      </div>
      {erro && <p className="text-sm text-rose-600">{erro}</p>}
      {ok && <p className="text-sm text-emerald-600 flex items-center gap-2"><CheckCircle2 className="w-4 h-4" />{ok}</p>}
      <Button onClick={enviar} disabled={enviando || !idEmp || !f.nome || !f.cpf || !f.valorAvaliacao} className="w-full sm:w-auto bg-gradient-to-r from-emerald-500 to-teal-600">
        {enviando && <Loader2 className="w-4 h-4 animate-spin mr-2" />}Cadastrar no CV CRM
      </Button>
    </div>
  );
}

function Documentos({ clientes }: { clientes: Cliente[] }) {
  const [tipos, setTipos] = useState<TipoDocumento[]>([]);
  const [idpre, setIdpre] = useState<string>(clientes[0]?.idprecadastro ? String(clientes[0].idprecadastro) : '');
  const [enviados, setEnviados] = useState<Record<string, 'enviando' | 'ok' | string>>({});

  useEffect(() => {
    api<{ dados: TipoDocumento[] }>('/api/cvcrm/tipos-documento').then((r) => setTipos(r.dados)).catch(() => setTipos([]));
  }, []);

  const enviar = async (tipo: TipoDocumento, arquivo: File) => {
    const chave = `${idpre}:${tipo.id}`;
    setEnviados((s) => ({ ...s, [chave]: 'enviando' }));
    const fd = new FormData();
    fd.set('arquivo', arquivo);
    fd.set('idprecadastro', idpre);
    fd.set('idtipo', String(tipo.id));
    try {
      await api('/api/cvcrm/documentos', { method: 'POST', body: fd });
      setEnviados((s) => ({ ...s, [chave]: 'ok' }));
    } catch (e: any) {
      setEnviados((s) => ({ ...s, [chave]: e.message }));
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-4 sm:p-6 space-y-4">
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label>Cliente</Label>
          <Select value={idpre} onValueChange={setIdpre}>
            <SelectTrigger><SelectValue placeholder="Escolha um cliente cadastrado" /></SelectTrigger>
            <SelectContent>
              {clientes.filter((c) => c.idprecadastro).map((c) => (
                <SelectItem key={`${c.idprecadastro}-${c.em}`} value={String(c.idprecadastro)}>{c.nome} · {c.empreendimento}{c.unidade ? ` · ${c.unidade}` : ''}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label>Ou nº do pré-cadastro no CV</Label>
          <Input inputMode="numeric" value={idpre} onChange={(e) => setIdpre(e.target.value.replace(/\D/g, ''))} placeholder="Ex.: 1234" />
        </div>
      </div>

      {!idpre ? (
        <p className="text-sm text-gray-500">Cadastre um cliente ou informe o número do pré-cadastro para anexar os documentos.</p>
      ) : (
        <ul className="divide-y divide-gray-200 dark:divide-gray-700">
          {tipos.map((t) => {
            const st = enviados[`${idpre}:${t.id}`];
            return (
              <li key={t.id} className="py-3 flex flex-col sm:flex-row sm:items-center gap-2 justify-between">
                <div>
                  <p className="font-medium text-gray-900 dark:text-gray-100">{t.nome}{t.obrigatorio && <span className="text-rose-500"> *</span>}</p>
                  {st === 'ok' && <p className="text-xs text-emerald-600 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" />Enviado ao CV</p>}
                  {st && st !== 'ok' && st !== 'enviando' && <p className="text-xs text-rose-600">{st}</p>}
                </div>
                <label className="inline-flex items-center gap-2 cursor-pointer text-sm px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700">
                  {st === 'enviando' ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileUp className="w-4 h-4" />}
                  {st === 'ok' ? 'Enviar outro' : 'Foto ou PDF'}
                  <input
                    type="file"
                    accept="application/pdf,image/*"
                    capture="environment"
                    className="hidden"
                    onChange={(e) => { const a = e.target.files?.[0]; if (a) enviar(t, a); e.target.value = ''; }}
                  />
                </label>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

type CorretorPortal = { id: string; nome: string; documento: string; email?: string; idcorretor_cv: number; ativo: boolean; primeiro_acesso_feito: boolean };

function MeusCorretores() {
  const [lista, setLista] = useState<CorretorPortal[] | null>(null);
  const [erro, setErro] = useState('');
  const [f, setF] = useState({ nome: '', documento: '', email: '', idcorretor_cv: '' });
  const [salvando, setSalvando] = useState(false);

  const carregar = useCallback(() => {
    api<{ dados: CorretorPortal[] }>('/api/cvcrm/corretores').then((r) => setLista(r.dados)).catch((e) => setErro(e.message));
  }, []);
  useEffect(() => { carregar(); }, [carregar]);

  const adicionar = async () => {
    setSalvando(true);
    setErro('');
    try {
      await api('/api/cvcrm/corretores', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) });
      setF({ nome: '', documento: '', email: '', idcorretor_cv: '' });
      carregar();
    } catch (e: any) {
      setErro(e.message);
    } finally {
      setSalvando(false);
    }
  };

  const alterar = async (id: string, mudanca: { ativo?: boolean; resetarSenha?: boolean }) => {
    try {
      await api('/api/cvcrm/corretores', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, ...mudanca }) });
      carregar();
    } catch (e: any) {
      setErro(e.message);
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-4 sm:p-6 space-y-5">
      <div>
        <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">Adicionar corretor</h3>
        <div className="grid sm:grid-cols-4 gap-3">
          <div className="space-y-1 sm:col-span-2"><Label>Nome</Label><Input value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} /></div>
          <div className="space-y-1"><Label>CPF</Label><Input inputMode="numeric" placeholder="000.000.000-00" value={f.documento} onChange={(e) => setF({ ...f, documento: mascaraCpf(e.target.value) })} /></div>
          <div className="space-y-1"><Label>Código no CV</Label><Input inputMode="numeric" placeholder="Ex.: 1234" value={f.idcorretor_cv} onChange={(e) => setF({ ...f, idcorretor_cv: e.target.value.replace(/\D/g, '') })} /></div>
          <div className="space-y-1 sm:col-span-3"><Label>E-mail (opcional)</Label><Input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
          <div className="flex items-end">
            <Button className="w-full" onClick={adicionar} disabled={salvando || !f.nome || f.documento.replace(/\D/g, '').length !== 11 || !f.idcorretor_cv}>
              {salvando && <Loader2 className="w-4 h-4 animate-spin mr-2" />}Adicionar
            </Button>
          </div>
        </div>
        <p className="text-xs text-gray-500 mt-2">O código no CV é o ID do corretor no CV CRM. Depois de adicionado, o corretor entra na tela inicial em &quot;Criar meu acesso&quot; com o CPF.</p>
      </div>

      {erro && <p className="text-sm text-rose-600">{erro}</p>}
      {!lista && !erro && <Loader2 className="w-5 h-5 animate-spin text-gray-400" />}
      {lista && lista.length === 0 && <p className="text-sm text-gray-500">Nenhum corretor cadastrado ainda.</p>}
      {lista && lista.length > 0 && (
        <ul className="divide-y divide-gray-200 dark:divide-gray-700">
          {lista.map((c) => (
            <li key={c.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className={`font-medium ${c.ativo ? 'text-gray-900 dark:text-gray-100' : 'text-gray-400 line-through'}`}>{c.nome}</p>
                <p className="text-xs text-gray-500">CPF {mascaraCpf(c.documento)} · código CV {c.idcorretor_cv} · {c.primeiro_acesso_feito ? 'acesso criado' : 'aguardando primeiro acesso'}</p>
              </div>
              <div className="flex gap-2">
                {c.primeiro_acesso_feito && <Button variant="outline" size="sm" onClick={() => alterar(c.id, { resetarSenha: true })}>Zerar senha</Button>}
                <Button variant="outline" size="sm" onClick={() => alterar(c.id, { ativo: !c.ativo })}>{c.ativo ? 'Desativar' : 'Reativar'}</Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
