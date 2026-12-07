'use client';

import { useState, useEffect } from 'react';
import { UploadPDF } from '@/components/custom/upload-pdf';
import { FormComissao } from '@/components/custom/form-comissao';
import { supabase } from '@/lib/supabase';
import { DadosExtraidos, Configuracao } from '@/types/comissao';
import { FileText, Settings, TrendingUp, LayoutDashboard, Building2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export default function Home() {
  const [etapa, setEtapa] = useState<'upload' | 'formulario'>('upload');
  const [dadosExtraidos, setDadosExtraidos] = useState<DadosExtraidos | null>(null);
  const [arquivoPDF, setArquivoPDF] = useState<File | null>(null);
  const [configuracao, setConfiguracao] = useState<Configuracao | null>(null);
  const [mensagemSucesso, setMensagemSucesso] = useState('');

  useEffect(() => {
    carregarConfiguracao();
  }, []);

  const carregarConfiguracao = async () => {
    const { data } = await supabase
      .from('configuracoes')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (data) {
      setConfiguracao(data);
    }
  };

  const handleDadosExtraidos = (dados: DadosExtraidos, arquivo: File) => {
    setDadosExtraidos(dados);
    setArquivoPDF(arquivo);
    setEtapa('formulario');
  };

  const handleSalvarComissao = async (dados: any) => {
    try {
      const { data, error } = await supabase
        .from('comissoes')
        .insert(dados)
        .select()
        .single();

      if (error) throw error;

      setMensagemSucesso('Comissão salva com sucesso!');
      
      // Reset após 3 segundos
      setTimeout(() => {
        setEtapa('upload');
        setDadosExtraidos(null);
        setArquivoPDF(null);
        setMensagemSucesso('');
      }, 3000);
    } catch (error) {
      console.error('Erro ao salvar comissão:', error);
      alert('Erro ao salvar comissão. Verifique sua conexão com o banco de dados.');
    }
  };

  const voltarParaUpload = () => {
    setEtapa('upload');
    setDadosExtraidos(null);
    setArquivoPDF(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-gray-900 dark:via-blue-950 dark:to-indigo-950">
      {/* Header */}
      <header className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border-b border-gray-200 dark:border-gray-700 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  Gestão de Comissões
                </h1>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Sistema de corretagem profissional
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <Link href="/">
                <Button variant="outline" className="gap-2">
                  <Building2 className="w-4 h-4" />
                  Portal do Corretor
                </Button>
              </Link>
              <Link href="/painel">
                <Button variant="outline" className="gap-2">
                  <LayoutDashboard className="w-4 h-4" />
                  Painel
                </Button>
              </Link>
              <Link href="/configuracoes">
                <Button variant="outline" className="gap-2">
                  <Settings className="w-4 h-4" />
                  Configurações
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {mensagemSucesso && (
          <div className="mb-6 p-4 bg-emerald-50 dark:bg-emerald-950/20 border-2 border-emerald-500 rounded-xl">
            <p className="text-emerald-700 dark:text-emerald-300 font-semibold text-center">
              ✓ {mensagemSucesso}
            </p>
          </div>
        )}

        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-8">
          {/* Indicador de Etapas */}
          <div className="flex items-center justify-center mb-8">
            <div className="flex items-center gap-4">
              <div className={`flex items-center gap-2 px-4 py-2 rounded-full ${
                etapa === 'upload' 
                  ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white' 
                  : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
              }`}>
                <FileText className="w-4 h-4" />
                <span className="font-semibold text-sm">1. Upload PDF</span>
              </div>
              <div className="w-8 h-0.5 bg-gray-300 dark:bg-gray-600" />
              <div className={`flex items-center gap-2 px-4 py-2 rounded-full ${
                etapa === 'formulario' 
                  ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white' 
                  : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
              }`}>
                <Settings className="w-4 h-4" />
                <span className="font-semibold text-sm">2. Dados e Cálculo</span>
              </div>
            </div>
          </div>

          {/* Conteúdo */}
          {etapa === 'upload' && (
            <div>
              <div className="text-center mb-8">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">
                  Envie o PDF da Incorporadora
                </h2>
                <p className="text-gray-500 dark:text-gray-400">
                  O sistema irá extrair automaticamente os dados do documento
                </p>
              </div>
              <UploadPDF onDadosExtraidos={handleDadosExtraidos} />
            </div>
          )}

          {etapa === 'formulario' && dadosExtraidos && (
            <div>
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">
                    Conferir e Editar Dados
                  </h2>
                  <p className="text-gray-500 dark:text-gray-400">
                    Revise os dados extraídos e calcule as comissões
                  </p>
                </div>
                <Button variant="outline" onClick={voltarParaUpload}>
                  Voltar
                </Button>
              </div>
              <FormComissao
                dadosIniciais={dadosExtraidos}
                configuracao={configuracao}
                onSalvar={handleSalvarComissao}
              />
            </div>
          )}
        </div>

        {/* Cards Informativos */}
        {etapa === 'upload' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg">
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center mb-4">
                <FileText className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">
                Extração Automática
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Os dados do PDF são extraídos automaticamente para agilizar o processo
              </p>
            </div>

            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg">
              <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-900/30 rounded-xl flex items-center justify-center mb-4">
                <TrendingUp className="w-6 h-6 text-emerald-600" />
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">
                Cálculo Preciso
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Comissões calculadas automaticamente com base nos percentuais configurados
              </p>
            </div>

            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg">
              <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-xl flex items-center justify-center mb-4">
                <Settings className="w-6 h-6 text-purple-600" />
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">
                Totalmente Configurável
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Ajuste os percentuais de comissão a qualquer momento nas configurações
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
