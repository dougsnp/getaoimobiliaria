import { DadosExtraidos } from '@/types/comissao';

export async function extrairDadosPDF(file: File): Promise<DadosExtraidos> {
  // Simula extração de PDF - em produção, usar pdf-parse ou API de OCR
  // Por enquanto, retorna dados vazios para preenchimento manual
  
  return new Promise((resolve) => {
    const reader = new FileReader();
    
    reader.onload = async (e) => {
      const text = e.target?.result as string;
      
      // Aqui você pode implementar regex para extrair dados do PDF
      // Exemplo básico de extração (ajustar conforme padrão do PDF):
      const dados: DadosExtraidos = {
        nome_cliente: extrairCampo(text, /nome[:\s]+([^\n]+)/i) || '',
        quadra: extrairCampo(text, /quadra[:\s]+([^\n]+)/i) || '',
        lote: extrairCampo(text, /lote[:\s]+([^\n]+)/i) || '',
        valor_total: extrairValor(text, /valor\s+total[:\s]+R?\$?\s*([\d.,]+)/i) || '',
        valor_pago_incorporadora: extrairValor(text, /valor\s+pago[:\s]+R?\$?\s*([\d.,]+)/i) || '',
        numero_parcela: extrairCampo(text, /parcela[:\s]+(\d+\/\d+)/i) || '',
      };
      
      resolve(dados);
    };
    
    reader.readAsText(file);
  });
}

function extrairCampo(texto: string, regex: RegExp): string {
  const match = texto.match(regex);
  return match ? match[1].trim() : '';
}

function extrairValor(texto: string, regex: RegExp): string {
  const match = texto.match(regex);
  if (match) {
    return match[1].replace(/\./g, '').replace(',', '.');
  }
  return '';
}
