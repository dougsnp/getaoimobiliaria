'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/lib/supabase';
import { Settings, Save, AlertCircle, ArrowLeft } from 'lucide-react';
import { Configuracao } from '@/types/comissao';
import Link from 'next/link';

export default function ConfiguracoesPage() {
  const [configuracao, setConfiguracao] = useState<Configuracao | null>(null);
  const [percentualImobiliaria, setPercentualImobiliaria] = useState('40');
  const [percentualCorretor, setPercentualCorretor] = useState('60');
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState('');

  useEffect(() => {
    carregarConfiguracao();
  }, []);

  const carregarConfiguracao = async () => {
    const { data, error } = await supabase
      .from('configuracoes')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (data) {
      setConfiguracao(data);
      setPercentualImobiliaria(data.percentual_imobiliaria.toString());
      setPercentualCorretor(data.percentual_corretor.toString());
    }
  };

  const salvarConfiguracao = async () => {
    const imobiliaria = parseFloat(percentualImobiliaria);
    const corretor = parseFloat(percentualCorretor);

    if (imobiliaria + corretor !== 100) {
      setMensagem('A soma dos percentuais deve ser 100%');
      return;
    }

    setSalvando(true);
    setMensagem('');

    try {
      if (configuracao) {
        const { error } = await supabase
          .from('configuracoes')
          .update({
            percentual_imobiliaria: imobiliaria,
            percentual_corretor: corretor,
            updated_at: new Date().toISOString(),
          })
          .eq('id', configuracao.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('configuracoes')
          .insert({
            percentual_imobiliaria: imobiliaria,
            percentual_corretor: corretor,
          });

        if (error) throw error;
      }

      setMensagem('Configuração salva com sucesso!');
      carregarConfiguracao();
    } catch (error) {
      console.error('Erro ao salvar:', error);
      setMensagem('Erro ao salvar configuração');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-950 p-4 sm:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <Link href="/comissoes">
            <Button variant="outline" className="gap-2">
              <ArrowLeft className="w-4 h-4" />
              Voltar
            </Button>
          </Link>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-8">
          <div className="flex items-center gap-4 mb-8">
            <div className="p-3 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl">
              <Settings className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                Configurações
              </h1>
              <p className="text-gray-500 dark:text-gray-400">
                Configure os percentuais de comissão
              </p>
            </div>
          </div>

          <div className="space-y-6">
            <div className="p-6 bg-blue-50 dark:bg-blue-950/20 rounded-xl border-2 border-blue-200 dark:border-blue-800">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
                <div>
                  <h3 className="font-semibold text-blue-900 dark:text-blue-100 mb-1">
                    Importante
                  </h3>
                  <p className="text-sm text-blue-700 dark:text-blue-300">
                    A soma dos percentuais deve ser exatamente 100%. Esses valores serão aplicados
                    automaticamente em todos os cálculos de comissão.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="percentual_imobiliaria">
                  Percentual da Imobiliária (%)
                </Label>
                <Input
                  id="percentual_imobiliaria"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={percentualImobiliaria}
                  onChange={(e) => setPercentualImobiliaria(e.target.value)}
                  className="text-lg"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="percentual_corretor">
                  Percentual do Corretor (%)
                </Label>
                <Input
                  id="percentual_corretor"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={percentualCorretor}
                  onChange={(e) => setPercentualCorretor(e.target.value)}
                  className="text-lg"
                />
              </div>
            </div>

            <div className="p-6 bg-gray-50 dark:bg-gray-900 rounded-xl">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">
                    Total dos percentuais
                  </p>
                  <p className={`text-2xl font-bold ${
                    parseFloat(percentualImobiliaria) + parseFloat(percentualCorretor) === 100
                      ? 'text-emerald-600'
                      : 'text-red-600'
                  }`}>
                    {(parseFloat(percentualImobiliaria) + parseFloat(percentualCorretor)).toFixed(2)}%
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">
                    Status
                  </p>
                  <p className={`text-sm font-semibold ${
                    parseFloat(percentualImobiliaria) + parseFloat(percentualCorretor) === 100
                      ? 'text-emerald-600'
                      : 'text-red-600'
                  }`}>
                    {parseFloat(percentualImobiliaria) + parseFloat(percentualCorretor) === 100
                      ? '✓ Válido'
                      : '✗ Inválido'
                    }
                  </p>
                </div>
              </div>
            </div>

            {mensagem && (
              <div className={`p-4 rounded-xl ${
                mensagem.includes('sucesso')
                  ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-300'
                  : 'bg-red-50 dark:bg-red-950/20 text-red-700 dark:text-red-300'
              }`}>
                {mensagem}
              </div>
            )}

            <Button
              onClick={salvarConfiguracao}
              disabled={salvando || parseFloat(percentualImobiliaria) + parseFloat(percentualCorretor) !== 100}
              className="w-full bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 text-lg py-6"
            >
              <Save className="w-5 h-5 mr-2" />
              {salvando ? 'Salvando...' : 'Salvar Configuração'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
