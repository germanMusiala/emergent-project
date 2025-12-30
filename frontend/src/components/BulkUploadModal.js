import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import axios from "axios";
import { API } from "@/App";

const BulkUploadModal = ({ isOpen, onClose, token }) => {
  const [step, setStep] = useState(1);
  const [selectedFile, setSelectedFile] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [results, setResults] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) validateAndSetFile(file);
  };

  const validateAndSetFile = (file) => {
    const validTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
    if (!validTypes.includes(file.type)) {
      toast.error("Apenas imagens (JPG, PNG) ou PDF são permitidos");
      return;
    }
    if (file.size > 10 * 1024 * 1024) { // 10MB limit
      toast.error("Ficheiro muito grande. Máximo 10MB");
      return;
    }
    setSelectedFile(file);
    toast.success("Ficheiro carregado com sucesso!");
  };

  const handleDragOver = (e) => { e.preventDefault(); setIsDragging(true); };
  const handleDragLeave = (e) => { e.preventDefault(); setIsDragging(false); };
  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) validateAndSetFile(file);
  };

  const handleProcess = async () => {
    if (!selectedFile) return;
    setProcessing(true);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

      const response = await axios.post(`${API}/buyer/bulk-search`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          'Authorization': `Bearer ${token}`
        }
      });

      setResults(response.data);
      setStep(2);
      toast.success("Lista processada com sucesso!");
    } catch (error) {
      console.error("Processing error:", error);
      toast.error(error.response?.data?.detail || "Erro ao processar lista. Tente novamente.");
    } finally {
      setProcessing(false);
    }
  };

  const handleReset = () => {
    setStep(1);
    setSelectedFile(null);
    setResults(null);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) { handleReset(); onClose(); } }}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-slate-900 border border-white/10 text-white">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold flex items-center gap-2">
            📄 Upload de Lista de Peças (AI)
          </DialogTitle>
        </DialogHeader>

        {step === 1 && (
          <div className="space-y-6">
            <div className="bg-blue-500/10 p-6 rounded-xl border border-blue-500/30">
              <h3 className="font-bold text-blue-400 text-lg mb-2">📤 Faça Upload da sua Lista</h3>
              <p className="text-slate-300 text-sm mb-4">
                Tire uma foto da sua lista de peças (papel, caderno) ou faça upload de um PDF.
                Nossa IA irá identificar as peças e buscar os melhores preços automaticamente.
              </p>
              
              <div 
                className={`border-2 border-dashed rounded-xl p-8 text-center transition-all ${
                  isDragging 
                    ? 'border-blue-500 bg-blue-500/20' 
                    : 'border-slate-600 hover:border-slate-500 bg-slate-800/50'
                }`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
              >
                {selectedFile ? (
                  <div>
                    <div className="text-5xl mb-4">
                      {selectedFile.type.includes('pdf') ? '📄' : '🖼️'}
                    </div>
                    <p className="text-lg font-semibold text-white">{selectedFile.name}</p>
                    <p className="text-sm text-slate-400 mt-2">
                      {(selectedFile.size / 1024).toFixed(2)} KB
                    </p>
                    <Button
                      onClick={() => setSelectedFile(null)}
                      variant="outline"
                      className="mt-4 border-slate-600 text-slate-300 hover:bg-slate-800"
                    >
                      Remover
                    </Button>
                  </div>
                ) : (
                  <div>
                    <div className="text-5xl mb-4 text-slate-500">☁️</div>
                    <p className="text-lg font-semibold text-white mb-2">
                      Arraste ou clique para fazer upload
                    </p>
                    <input
                      type="file"
                      accept="image/*,application/pdf"
                      onChange={handleFileSelect}
                      className="hidden"
                      id="file-upload"
                    />
                    <label 
                      htmlFor="file-upload"
                      className="inline-block px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg cursor-pointer transition-colors"
                    >
                      Escolher Ficheiro
                    </label>
                  </div>
                )}
              </div>
            </div>

            <Button
              onClick={handleProcess}
              disabled={!selectedFile || processing}
              className="w-full h-12 text-lg bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
            >
              {processing ? (
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  A processar com IA...
                </div>
              ) : (
                "🔍 Analisar e Buscar Peças"
              )}
            </Button>
          </div>
        )}

        {step === 2 && results && (
          <div className="space-y-6">
            <div className="bg-slate-800/50 p-6 rounded-xl border border-slate-700">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h3 className="font-bold text-green-400 text-xl">✅ Orçamento Pro-Forma Gerado</h3>
                  <p className="text-slate-400 text-sm">ID: {results.invoice_id.slice(0, 8)}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-slate-400">Total Estimado</p>
                  <p className="text-2xl font-bold text-white">
                    {results.total_estimated.toLocaleString()} {results.currency}
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-800 text-slate-300 text-xs uppercase">
                    <tr>
                      <th className="px-4 py-3">Peça Solicitada</th>
                      <th className="px-4 py-3">Encontrada</th>
                      <th className="px-4 py-3 text-right">Preço Unit.</th>
                      <th className="px-4 py-3 text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700">
                    {results.items.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-800/30">
                        <td className="px-4 py-3">
                          <p className="font-medium text-white">{item.requested.name}</p>
                          <p className="text-xs text-slate-500">
                            {item.requested.brand} {item.requested.model} (x{item.requested.quantity})
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          {item.found ? (
                            <span className="inline-flex items-center gap-1 text-green-400 text-sm">
                              ✓ {item.match_details.title}
                            </span>
                          ) : (
                            <span className="text-red-400 text-sm">✗ Não encontrada</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-300">
                          {item.price > 0 ? item.price.toLocaleString() : '-'}
                        </td>
                        <td className="px-4 py-3 text-right font-medium text-white">
                          {item.subtotal > 0 ? item.subtotal.toLocaleString() : '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex gap-3">
              <Button onClick={handleReset} variant="outline" className="flex-1 border-slate-600 text-slate-300 hover:bg-slate-800">
                Nova Pesquisa
              </Button>
              <Button className="flex-1 bg-green-600 hover:bg-green-700">
                🛒 Adicionar ao Carrinho
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default BulkUploadModal;