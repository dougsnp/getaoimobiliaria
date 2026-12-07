'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  LayoutDashboard, 
  Search, 
  Filter, 
  Download,
  Eye,
  Calendar,
  TrendingUp,
  Users,
  DollarSign
} from 'lucide-react';
import Link from 'next/link';

interface Comissao {
  id: string;
  nome_cliente: string;
  quadra: string;
  lote: string;
  valor_total: number;
  valor_pago_incorporadora: number;
  numero_parcela: string;
  percentual_imobiliaria: number;
  percentual_corretor: number;
  valor_imobiliaria: number;
  valor_corretor: number;
  data_pagamento: string | null;
  observacoes: string | null;
  created_at: string;
}

export default function PainelPage() {
  const [comissoes, setComissoes] = useState<Comissao[]>([]);
  const [comissoesFiltradas, setComissoesFiltradas] = useState<Comissao[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [busca, setBusca] = useState('');
  const [filtroQuadra, setFiltroQuadra] = useState('');
  const [comissaoSelecionada, setComissaoSelecionada] = useState<Comissao | null>(null);

  useEffect(() => {
    carregarComissoes();
  }, []);

  useEffect(() => {
    filtrarComissoes();
  }, [busca, filtroQuadra, comissoes]);

  const carregarComissoes = async () => {
    setCarregando(true);
    const { data, error } = await supabase
      .from('comissoes')
      .select('*')
      .order('created_at', { ascending: false });

    if (data) {
      setComissoes(data);
    }
    setCarregando(false);
  };

  const filtrarComissoes = () => {
    let resultado = [...comissoes];

    if (busca) {
      resultado = resultado.filter(c => 
        c.nome_cliente.toLowerCase().includes(busca.toLowerCase()) ||
        c.lote.toLowerCase().includes(busca.toLowerCase())
      );
    }

    if (filtroQuadra) {
      resultado = resultado.filter(c => 
        c.quadra.toLowerCase().includes(filtroQuadra.toLowerCase())
      );
    }

    setComissoesFiltradas(resultado);
  };

  const calcularTotais = () => {
    const totalImobiliaria = comissoesFiltradas.reduce((acc, c) => acc + c.valor_imobiliaria, 0);
    const totalCorretor = comissoesFiltradas.reduce((acc, c) => acc + c.valor_corretor, 0);
    const totalGeral = comissoesFiltradas.reduce((acc, c) => acc + c.valor_pago_incorporadora, 0);

    return { totalImobiliaria, totalCorretor, totalGeral };
  };

  const totais = calcularTotais();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-gray-900 dark:via-blue-950 dark:to-indigo-950">
      {/* Header */}
      <header className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border-b border-gray-200 dark:border-gray-700 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl">
                <LayoutDashboard className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  Painel Administrativo
                </h1>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Histórico e gestão de comissões
                </p>
              </div>
            </div>
            <Link href="/comissoes">
              <Button variant="outline">
                Voltar ao Início
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Cards de Resumo */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-xl">
                <DollarSign className="w-6 h-6 text-blue-600" />
              </div>
              <span className="text-sm text-gray-500 dark:text-gray-400">Total Geral</span>
            </div>
            <p className="text-3xl font-bold text-gray-900 dark:text-gray-100">
              R$ {totais.totalGeral.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {comissoesFiltradas.length} comissões
            </p>
          </div>

          <div className="bg-gradient-to-br from-blue-500 to-indigo-600 p-6 rounded-2xl shadow-lg text-white">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-white/20 rounded-xl">
                <TrendingUp className="w-6 h-6" />
              </div>
              <span className="text-sm opacity-90">Imobiliária</span>
            </div>
            <p className="text-3xl font-bold">
              R$ {totais.totalImobiliaria.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </p>
            <p className="text-sm opacity-90 mt-1">
              Total acumulado
            </p>
          </div>

          <div className="bg-gradient-to-br from-emerald-500 to-teal-600 p-6 rounded-2xl shadow-lg text-white">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-white/20 rounded-xl">
                <Users className="w-6 h-6" />
              </div>
              <span className="text-sm opacity-90">Corretores</span>
            </div>
            <p className="text-3xl font-bold">
              R$ {totais.totalCorretor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </p>
            <p className="text-sm opacity-90 mt-1">
              Total acumulado
            </p>
          </div>
        </div>

        {/* Filtros */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6 mb-8">
          <div className="flex items-center gap-2 mb-4">
            <Filter className="w-5 h-5 text-gray-600 dark:text-gray-400" />
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              Filtros
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="busca">Buscar por Cliente ou Lote</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  id="busca"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  placeholder="Digite para buscar..."
                  className="pl-10"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="quadra">Filtrar por Quadra</Label>
              <Input
                id="quadra"
                value={filtroQuadra}
                onChange={(e) => setFiltroQuadra(e.target.value)}
                placeholder="Ex: A1"
              />
            </div>
            <div className="flex items-end">
              <Button
                variant="outline"
                onClick={() => {
                  setBusca('');
                  setFiltroQuadra('');
                }}
                className="w-full"
              >
                Limpar Filtros
              </Button>
            </div>
          </div>
        </div>

        {/* Tabela de Comissões */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg overflow-hidden">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
                Histórico de Comissões
              </h2>
              <Button className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700">
                <Download className="w-4 h-4 mr-2" />
                Exportar Excel
              </Button>
            </div>
          </div>

          {carregando ? (
            <div className="p-12 text-center">
              <p className="text-gray-500 dark:text-gray-400">Carregando...</p>
            </div>
          ) : comissoesFiltradas.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-gray-500 dark:text-gray-400">
                Nenhuma comissão encontrada
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-900">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Cliente
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Quadra/Lote
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Parcela
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Valor Pago
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Imobiliária
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Corretor
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Data
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Ações
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {comissoesFiltradas.map((comissao) => (
                    <tr 
                      key={comissao.id}
                      className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                          {comissao.nome_cliente}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900 dark:text-gray-100">
                          {comissao.quadra} / {comissao.lote}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900 dark:text-gray-100">
                          {comissao.numero_parcela}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                          R$ {comissao.valor_pago_incorporadora.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-blue-600 dark:text-blue-400 font-medium">
                          R$ {comissao.valor_imobiliaria.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-emerald-600 dark:text-emerald-400 font-medium">
                          R$ {comissao.valor_corretor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                          {comissao.data_pagamento 
                            ? new Date(comissao.data_pagamento).toLocaleDateString('pt-BR')
                            : '-'
                          }
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setComissaoSelecionada(comissao)}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* Modal de Detalhes */}
      {comissaoSelecionada && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setComissaoSelecionada(null)}
        >
          <div 
            className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                Detalhes da Comissão
              </h3>
            </div>
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Cliente</p>
                  <p className="font-semibold text-gray-900 dark:text-gray-100">
                    {comissaoSelecionada.nome_cliente}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Quadra / Lote</p>
                  <p className="font-semibold text-gray-900 dark:text-gray-100">
                    {comissaoSelecionada.quadra} / {comissaoSelecionada.lote}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Valor Total</p>
                  <p className="font-semibold text-gray-900 dark:text-gray-100">
                    R$ {comissaoSelecionada.valor_total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Parcela</p>
                  <p className="font-semibold text-gray-900 dark:text-gray-100">
                    {comissaoSelecionada.numero_parcela}
                  </p>
                </div>
              </div>

              <div className="p-6 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-950 rounded-xl">
                <h4 className="font-semibold text-gray-900 dark:text-gray-100 mb-4">
                  Cálculo de Comissões
                </h4>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Valor Pago:</span>
                    <span className="font-semibold text-gray-900 dark:text-gray-100">
                      R$ {comissaoSelecionada.valor_pago_incorporadora.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">
                      Imobiliária ({comissaoSelecionada.percentual_imobiliaria}%):
                    </span>
                    <span className="font-semibold text-blue-600">
                      R$ {comissaoSelecionada.valor_imobiliaria.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">
                      Corretor ({comissaoSelecionada.percentual_corretor}%):
                    </span>
                    <span className="font-semibold text-emerald-600">
                      R$ {comissaoSelecionada.valor_corretor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              </div>

              {comissaoSelecionada.observacoes && (
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">Observações</p>
                  <p className="text-gray-900 dark:text-gray-100 bg-gray-50 dark:bg-gray-900 p-4 rounded-xl">
                    {comissaoSelecionada.observacoes}
                  </p>
                </div>
              )}
            </div>
            <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex gap-3">
              <Button
                variant="outline"
                onClick={() => setComissaoSelecionada(null)}
                className="flex-1"
              >
                Fechar
              </Button>
              <Button className="flex-1 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700">
                <Download className="w-4 h-4 mr-2" />
                Gerar PDF
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
