'use client';

import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, FileText, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { extrairDadosPDF } from '@/lib/pdf-extractor';
import { DadosExtraidos } from '@/types/comissao';

interface UploadPDFProps {
  onDadosExtraidos: (dados: DadosExtraidos, arquivo: File) => void;
}

export function UploadPDF({ onDadosExtraidos }: UploadPDFProps) {
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [processando, setProcessando] = useState(false);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file && file.type === 'application/pdf') {
      setArquivo(file);
      setProcessando(true);
      
      try {
        const dados = await extrairDadosPDF(file);
        onDadosExtraidos(dados, file);
      } catch (error) {
        console.error('Erro ao extrair dados do PDF:', error);
      } finally {
        setProcessando(false);
      }
    }
  }, [onDadosExtraidos]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf']
    },
    maxFiles: 1
  });

  const removerArquivo = () => {
    setArquivo(null);
  };

  return (
    <div className="w-full">
      {!arquivo ? (
        <div
          {...getRootProps()}
          className={`
            border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer
            transition-all duration-300 ease-in-out
            ${isDragActive 
              ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/20' 
              : 'border-gray-300 dark:border-gray-700 hover:border-blue-400 hover:bg-gray-50 dark:hover:bg-gray-800/50'
            }
          `}
        >
          <input {...getInputProps()} />
          <Upload className="w-16 h-16 mx-auto mb-4 text-gray-400" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
            {isDragActive ? 'Solte o PDF aqui' : 'Arraste o PDF ou clique para selecionar'}
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Apenas arquivos PDF são aceitos
          </p>
        </div>
      ) : (
        <div className="border-2 border-blue-500 rounded-2xl p-6 bg-blue-50 dark:bg-blue-950/20">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <FileText className="w-12 h-12 text-blue-600" />
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-gray-100">
                  {arquivo.name}
                </h4>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {(arquivo.size / 1024).toFixed(2)} KB
                </p>
                {processando && (
                  <p className="text-sm text-blue-600 font-medium mt-1">
                    Processando PDF...
                  </p>
                )}
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={removerArquivo}
              className="hover:bg-red-100 dark:hover:bg-red-950/20"
            >
              <X className="w-5 h-5 text-red-600" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
