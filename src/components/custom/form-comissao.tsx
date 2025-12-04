'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { DadosExtraidos, Configuracao } from '@/types/comissao';
import { Calculator, Save } from 'lucide-react';

interface FormComissaoProps {
  dadosIniciais: DadosExtraidos;
  configuracao: Configuracao | null;
  onSalvar: (dados: any) => void;
}

export function FormComissao({ dadosIniciais, configuracao, onSalvar }: FormComissaoProps) {
  const [dados, setDados] = useState(dadosIniciais);
  const [dataPagamento, setDataPagamento] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [calculos, setCalculos] = useState<any>(null);

  const calcularComissoes = () => {
    if (!configuracao) return;

    const valorPago = parseFloat(dados.valor_pago_incorporadora.replace(',', '.')) || 0;
    const valorImobiliaria = (valorPago * configuracao.percentual_imobiliaria) / 100;
    const valorCorretor = (valorPago * configuracao.percentual_corretor) / 100;

    setCalculos({
      valor_pago: valorPago,
      percentual_imobiliaria: configuracao.percentual_imobiliaria,
      percentual_corretor: configuracao.percentual_corretor,
      valor_imobiliaria: valorImobiliaria,
      valor_corretor: valorCorretor,
    });
  };

  const handleSalvar = () => {
    if (!calculos) {
      alert('Calcule as comissões antes de salvar');
      return;
    }

    const dadosCompletos = {
      nome_cliente: dados.nome_cliente,
      quadra: dados.quadra,
      lote: dados.lote,
      valor_total: parseFloat(dados.valor_total.replace(',', '.')) || 0,
      valor_pago_incorporadora: calculos.valor_pago,
      numero_parcela: dados.numero_parcela,
      percentual_imobiliaria: calculos.percentual_imobiliaria,
      percentual_corretor: calculos.percentual_corretor,
      valor_imobiliaria: calculos.valor_imobiliaria,
      valor_corretor: calculos.valor_corretor,
      data_pagamento: dataPagamento || null,
      observacoes: observacoes || null,
    };

    onSalvar(dadosCompletos);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <Label htmlFor="nome_cliente">Nome do Cliente</Label>
          <Input
            id="nome_cliente"
            value={dados.nome_cliente}
            onChange={(e) => setDados({ ...dados, nome_cliente: e.target.value })}
            placeholder="Digite o nome do cliente"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="quadra">Quadra</Label>
            <Input
              id="quadra"
              value={dados.quadra}
              onChange={(e) => setDados({ ...dados, quadra: e.target.value })}
              placeholder="Ex: A1"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="lote">Lote</Label>
            <Input
              id="lote"
              value={dados.lote}
              onChange={(e) => setDados({ ...dados, lote: e.target.value })}
              placeholder="Ex: 15"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="valor_total">Valor Total do Contrato</Label>
          <Input
            id="valor_total"
            value={dados.valor_total}
            onChange={(e) => setDados({ ...dados, valor_total: e.target.value })}
            placeholder="Ex: 250000.00"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="valor_pago">Valor Pago pela Incorporadora</Label>
          <Input
            id="valor_pago"
            value={dados.valor_pago_incorporadora}
            onChange={(e) => setDados({ ...dados, valor_pago_incorporadora: e.target.value })}
            placeholder="Ex: 10000.00"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="numero_parcela">Número da Parcela</Label>
          <Input
            id="numero_parcela"
            value={dados.numero_parcela}
            onChange={(e) => setDados({ ...dados, numero_parcela: e.target.value })}
            placeholder="Ex: 10/12"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="data_pagamento">Data do Pagamento</Label>
          <Input
            id="data_pagamento"
            type="date"
            value={dataPagamento}
            onChange={(e) => setDataPagamento(e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="observacoes">Observações</Label>
        <Textarea
          id="observacoes"
          value={observacoes}
          onChange={(e) => setObservacoes(e.target.value)}
          placeholder="Adicione observações relevantes..."
          rows={3}
        />
      </div>

      <div className="flex gap-4">
        <Button
          onClick={calcularComissoes}
          className="bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700"
        >
          <Calculator className="w-4 h-4 mr-2" />
          Calcular Comissões
        </Button>

        {calculos && (
          <Button
            onClick={handleSalvar}
            className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700"
          >
            <Save className="w-4 h-4 mr-2" />
            Salvar Comissão
          </Button>
        )}
      </div>

      {calculos && (
        <div className="mt-8 p-6 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900 rounded-2xl border-2 border-gray-200 dark:border-gray-700">
          <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-6">
            Cálculo de Comissões
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg">
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">Valor Recebido</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                R$ {calculos.valor_pago.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </p>
            </div>

            <div className="bg-gradient-to-br from-blue-500 to-indigo-600 p-6 rounded-xl shadow-lg text-white">
              <p className="text-sm opacity-90 mb-2">
                Imobiliária ({calculos.percentual_imobiliaria}%)
              </p>
              <p className="text-2xl font-bold">
                R$ {calculos.valor_imobiliaria.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </p>
            </div>

            <div className="bg-gradient-to-br from-emerald-500 to-teal-600 p-6 rounded-xl shadow-lg text-white">
              <p className="text-sm opacity-90 mb-2">
                Corretor ({calculos.percentual_corretor}%)
              </p>
              <p className="text-2xl font-bold">
                R$ {calculos.valor_corretor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
