// Dados fictícios usados enquanto o CV CRM não estiver configurado.
import type { Empreendimento, Unidade, Corretor, TipoDocumento } from './cvcrm';

export const demoEmpreendimentos: Empreendimento[] = [
  { id: 1, nome: 'Loteamento Demonstração I', cidade: 'Sua cidade', estado: 'UF', unidadesDisponiveis: 0 },
  { id: 2, nome: 'Loteamento Demonstração II', cidade: 'Sua cidade', estado: 'UF', unidadesDisponiveis: 0 },
];

const situacoes = ['Disponível', 'Disponível', 'Disponível', 'Reservada', 'Vendida', 'Bloqueada'];

export function demoUnidades(idEmpreendimento: number): Unidade[] {
  const unidades: Unidade[] = [];
  let id = idEmpreendimento * 1000;
  const quadras = idEmpreendimento === 1 ? ['A', 'B', 'C'] : ['A', 'B'];
  for (const q of quadras) {
    for (let l = 1; l <= 16; l++) {
      id++;
      const situacao = situacoes[(l * 7 + q.charCodeAt(0)) % situacoes.length];
      unidades.push({
        id,
        unidade: `Lote ${String(l).padStart(2, '0')}`,
        bloco: `Quadra ${q}`,
        etapa: 'Etapa 1',
        situacao,
        motivoBloqueio: situacao === 'Bloqueada' ? 'Área de preservação' : undefined,
      });
    }
  }
  return unidades;
}

export const demoCorretor: Corretor = { id: 0, nome: 'Corretor Demonstração', imobiliaria: 'Imobiliária Demo' };

export const demoTiposDocumento: TipoDocumento[] = [
  { id: 1, nome: 'RG ou CNH', obrigatorio: true },
  { id: 2, nome: 'CPF', obrigatorio: true },
  { id: 3, nome: 'Comprovante de renda', obrigatorio: true },
  { id: 4, nome: 'Comprovante de residência', obrigatorio: true },
  { id: 5, nome: 'Certidão de estado civil', obrigatorio: false },
];
