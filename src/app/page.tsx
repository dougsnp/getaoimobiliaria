'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Building2, Loader2, UserRound, Store, AlertTriangle } from 'lucide-react';

type Tipo = 'corretor' | 'imobiliaria';

const mascaraCpf = (v: string) =>
  v.replace(/\D/g, '').slice(0, 11).replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2');

export default function EntrarPage() {
  const router = useRouter();
  const [tipo, setTipo] = useState<Tipo>('corretor');
  const [modo, setModo] = useState<'entrar' | 'primeiro'>('entrar');
  const [cpf, setCpf] = useState('');
  const [senha, setSenha] = useState('');
  const [senha2, setSenha2] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');
  const [demo, setDemo] = useState(false);

  useEffect(() => {
    fetch('/api/auth/me').then((r) => r.json()).then((j) => {
      setDemo(Boolean(j.demo));
      if (j.sessao) router.replace('/portal');
    }).catch(() => {});
  }, [router]);

  const enviar = async () => {
    setErro('');
    if (modo === 'primeiro' && senha !== senha2) return setErro('As senhas não conferem');
    setCarregando(true);
    try {
      const r = await fetch(modo === 'entrar' ? '/api/auth/login' : '/api/auth/primeiro-acesso', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tipo, documento: cpf, senha: demo && modo === 'entrar' ? senha || 'demo' : senha }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.erro || 'Não foi possível entrar');
      router.replace('/portal');
    } catch (e: any) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  };

  const cpfOk = cpf.replace(/\D/g, '').length === 11;
  const podeEnviar = cpfOk && (demo && modo === 'entrar' ? true : modo === 'entrar' ? senha.length > 0 : senha.length >= 8 && senha2.length >= 8);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10 bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-gray-900 dark:via-blue-950 dark:to-indigo-950">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-3 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl">
          <Building2 className="w-7 h-7 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Sistema BASE</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Portal do corretor e da imobiliária</p>
        </div>
      </div>

      <div className="w-full max-w-md bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-6 space-y-5">
        <Tabs value={tipo} onValueChange={(v) => { setTipo(v as Tipo); setErro(''); }}>
          <TabsList className="grid grid-cols-2 w-full">
            <TabsTrigger value="corretor" className="gap-2"><UserRound className="w-4 h-4" />Corretor</TabsTrigger>
            <TabsTrigger value="imobiliaria" className="gap-2"><Store className="w-4 h-4" />Imobiliária</TabsTrigger>
          </TabsList>
        </Tabs>

        {demo && (
          <p className="text-xs p-2 rounded-lg bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-200 flex gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />Modo demonstração: o CV CRM ainda não está ligado. Qualquer CPF entra, sem senha.
          </p>
        )}

        <div className="space-y-1">
          <Label htmlFor="cpf">{tipo === 'corretor' ? 'CPF do corretor' : 'CPF do usuário da imobiliária'}</Label>
          <Input id="cpf" inputMode="numeric" autoComplete="username" placeholder="000.000.000-00" value={cpf} onChange={(e) => setCpf(mascaraCpf(e.target.value))} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="senha">{modo === 'entrar' ? 'Senha' : 'Crie uma senha (mínimo 8 caracteres)'}</Label>
          <Input id="senha" type="password" autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'} value={senha} onChange={(e) => setSenha(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && podeEnviar && enviar()} />
        </div>
        {modo === 'primeiro' && (
          <div className="space-y-1">
            <Label htmlFor="senha2">Repita a senha</Label>
            <Input id="senha2" type="password" autoComplete="new-password" value={senha2} onChange={(e) => setSenha2(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && podeEnviar && enviar()} />
          </div>
        )}

        {erro && <p className="text-sm text-rose-600">{erro}</p>}

        <Button className="w-full bg-gradient-to-r from-emerald-500 to-teal-600" onClick={enviar} disabled={!podeEnviar || carregando}>
          {carregando && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
          {modo === 'entrar' ? 'Entrar' : 'Criar acesso'}
        </Button>

        <p className="text-sm text-center text-gray-500">
          {modo === 'entrar' ? (
            <>Primeira vez aqui? <button className="text-emerald-700 dark:text-emerald-400 font-semibold underline" onClick={() => { setModo('primeiro'); setErro(''); }}>Criar meu acesso</button></>
          ) : (
            <>Já tem acesso? <button className="text-emerald-700 dark:text-emerald-400 font-semibold underline" onClick={() => { setModo('entrar'); setErro(''); }}>Entrar</button></>
          )}
        </p>
        {modo === 'primeiro' && (
          <p className="text-xs text-gray-500 text-center">{tipo === "corretor" ? "Sua imobiliária precisa ter cadastrado o seu CPF no portal." : "Seu CPF precisa estar autorizado como imobiliária."} A senha é deste sistema, não a do CV.</p>
        )}
      </div>

      <Link href="/comissoes" className="mt-6 text-xs text-gray-400 hover:text-gray-600">Gestão de comissões</Link>
    </div>
  );
}
