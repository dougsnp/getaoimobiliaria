export interface Configuracao {
  id: string;
  percentual_imobiliaria: number;
  percentual_corretor: number;
  created_at: string;
  updated_at: string;
}

export interface Comissao {
  id?: string;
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
  data_pagamento?: string;
  observacoes?: string;
  pdf_url?: string;
  created_at?: string;
  updated_at?: string;
}

export interface DadosExtraidos {
  nome_cliente: string;
  quadra: string;
  lote: string;
  valor_total: string;
  valor_pago_incorporadora: string;
  numero_parcela: string;
}
