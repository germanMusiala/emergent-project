import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import axios from "axios";
import { API } from "@/App";

const CAR_BRANDS = [
  "Toyota", "Honda", "BMW", "Mercedes-Benz", "Mazda", "Nissan", "Ford", 
  "Volkswagen", "Hyundai", "Kia", "Chevrolet", "Audi", "Mitsubishi", "Outro"
];

const BulkUploadModal = ({ isOpen, onClose }) => {
  const [step, setStep] = useState(1);
  const [carBrand, setCarBrand] = useState("");
  const [carModel, setCarModel] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [results, setResults] = useState(null);
  const [downloadingPDF, setDownloadingPDF] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      validateAndSetFile(file);
    }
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

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    
    const file = e.dataTransfer.files[0];
    if (file) {
      validateAndSetFile(file);
    }
  };

  const handleNext = () => {
    if (step === 1) {
      if (!carBrand || !carModel) {
        toast.error("Por favor, selecione a marca e modelo");
        return;
      }
      setStep(2);
    } else if (step === 2) {
      if (!selectedFile) {
        toast.error("Por favor, faça upload de uma imagem ou PDF");
        return;
      }
      handleProcess();
    }
  };

  const handleProcess = async () => {
    setProcessing(true);
    try {
      const formData = new FormData();
      formData.append('car_brand', carBrand);
      formData.append('car_model', carModel);
      formData.append('file', selectedFile);

      const response = await axios.post(`${API}/bulk-upload/process`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      setResults(response.data);
      setStep(3);
      toast.success("Lista processada com sucesso!");
    } catch (error) {
      console.error("Processing error:", error);
      toast.error(error.response?.data?.detail || "Erro ao processar lista");
    } finally {
      setProcessing(false);
    }
  };

  const handleDownloadPDF = async () => {
    setDownloadingPDF(true);
    try {
      const response = await axios.post(`${API}/bulk-upload/generate-pdf`, results, {
        responseType: 'blob'
      });

      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Bankada_Orcamento_${results.invoice_id}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();

      toast.success("PDF descarregado com sucesso!");
    } catch (error) {
      toast.error("Erro ao gerar PDF");
    } finally {
      setDownloadingPDF(false);
    }
  };

  const handleSendToCart = () => {
    const availableParts = results.extracted_parts.filter(p => p.available);
    if (availableParts.length === 0) {
      toast.error("Nenhuma peça disponível para adicionar ao carrinho");
      return;
    }
    // This would integrate with the cart system
    toast.info(`${availableParts.length} peças prontas para orçamento`);
    onClose();
  };

  const handleReset = () => {
    setStep(1);
    setCarBrand("");
    setCarModel("");
    setSelectedFile(null);
    setResults(null);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) { handleReset(); onClose(); } }}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl">📋 Upload de Lista de Peças</DialogTitle>
        </DialogHeader>

        {/* Progress Indicator */}
        <div className="flex items-center justify-between mb-6">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex items-center flex-1">
              <div className={`flex items-center justify-center w-10 h-10 rounded-full font-bold ${
                step === s ? 'bg-red-600 text-white' : 
                step > s ? 'bg-green-200 text-green-800' : 
                'bg-slate-200 text-slate-500'
              }`}>
                {s}
              </div>
              {s < 3 && (
                <div className={`flex-1 h-2 mx-2 ${
                  step > s ? 'bg-green-200' : 'bg-slate-200'
                }`} />
              )}
            </div>
          ))}
        </div>

        {/* Step 1: Select Car */}
        {step === 1 && (
          <div className="space-y-6">
            <div className="bg-red-50 p-6 rounded-lg border-2 border-red-200">
              <h3 className="font-bold text-red-900 text-xl mb-4">🚗 Passo 1: Selecione o Seu Veículo</h3>
              
              <div className="space-y-4">
                <div>
                  <Label className="text-base font-semibold">Marca do Carro</Label>
                  <select
                    value={carBrand}
                    onChange={(e) => setCarBrand(e.target.value)}
                    className="w-full mt-2 px-4 py-3 border-2 border-slate-300 rounded-lg text-base"
                  >
                    <option value="">Selecione a marca...</option>
                    {CAR_BRANDS.map((brand) => (
                      <option key={brand} value={brand}>{brand}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <Label className="text-base font-semibold">Modelo do Carro</Label>
                  <Input
                    value={carModel}
                    onChange={(e) => setCarModel(e.target.value)}
                    placeholder="Ex: Corolla, Civic, Serie 3..."
                    className="mt-2 h-12 text-base"
                  />
                </div>
              </div>
            </div>

            <Button
              onClick={handleNext}
              disabled={!carBrand || !carModel}
              className="w-full h-12 text-lg bg-red-600 hover:bg-red-700"
            >
              Próximo →
            </Button>
          </div>
        )}

        {/* Step 2: Upload File */}
        {step === 2 && (
          <div className="space-y-6">
            <div className="bg-blue-50 p-6 rounded-lg border-2 border-blue-200">
              <h3 className="font-bold text-blue-900 text-xl mb-4">📤 Passo 2: Faça Upload da Lista</h3>
              
              <div className="mb-4">
                <p className="text-slate-700 mb-2">
                  <strong>Veículo selecionado:</strong> {carBrand} {carModel}
                </p>
              </div>

              <div 
                className={`border-2 border-dashed rounded-lg p-8 text-center bg-white transition-colors ${
                  isDragging 
                    ? 'border-blue-500 bg-blue-50' 
                    : 'border-blue-300'
                }`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
              >
                {selectedFile ? (
                  <div>
                    <div className="text-6xl mb-4">
                      {selectedFile.type.includes('pdf') ? '📄' : '🖼️'}
                    </div>
                    <p className="text-lg font-semibold text-slate-800">{selectedFile.name}</p>
                    <p className="text-sm text-slate-600 mt-2">
                      {(selectedFile.size / 1024).toFixed(2)} KB
                    </p>
                    <Button
                      onClick={() => setSelectedFile(null)}
                      variant="outline"
                      className="mt-4"
                    >
                      Remover
                    </Button>
                  </div>
                ) : (
                  <div>
                    <div className="text-6xl mb-4">☁️</div>
                    <p className="text-lg font-semibold text-slate-800 mb-2">
                      Arraste ou clique para fazer upload
                    </p>
                    <p className="text-sm text-slate-600 mb-4">
                      Imagens (JPG, PNG) ou PDF até 10MB
                    </p>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/jpg,application/pdf"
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

              <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-sm text-yellow-800">
                  💡 <strong>Dica:</strong> Tire uma foto clara da lista de peças ou faça upload de um PDF.
                  A IA irá extrair automaticamente os nomes e qualidades das peças.
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <Button
                onClick={() => setStep(1)}
                variant="outline"
                className="flex-1 h-12 text-lg"
              >
                ← Voltar
              </Button>
              <Button
                onClick={handleNext}
                disabled={!selectedFile || processing}
                className="flex-1 h-12 text-lg bg-red-600 hover:bg-red-700"
              >
                {processing ? (
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    A processar...
                  </div>
                ) : (
                  "Processar Lista →"
                )}
              </Button>
            </div>
          </div>
        )}

        {/* Step 3: Results */}
        {step === 3 && results && (
          <div className="space-y-6">
            <div className="bg-green-50 p-6 rounded-lg border-2 border-green-200">
              <h3 className="font-bold text-green-900 text-xl mb-4">✅ Passo 3: Resultados</h3>
              
              <div className="mb-4 p-4 bg-white rounded-lg">
                <p><strong>Veículo:</strong> {results.car_brand} {results.car_model}</p>
                <p><strong>Factura ID:</strong> {results.invoice_id}</p>
                <p><strong>Data:</strong> {new Date().toLocaleDateString('pt-PT')}</p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full bg-white rounded-lg overflow-hidden">
                  <thead className="bg-red-600 text-white">
                    <tr>
                      <th className="px-4 py-3 text-left">#</th>
                      <th className="px-4 py-3 text-left">Peça</th>
                      <th className="px-4 py-3 text-left">Qualidade</th>
                      <th className="px-4 py-3 text-center">Status</th>
                      <th className="px-4 py-3 text-right">Preço</th>
                      <th className="px-4 py-3 text-center">Ação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.extracted_parts.map((part, idx) => (
                      <tr key={idx} className={`border-b ${part.available ? 'hover:bg-green-50' : 'hover:bg-red-50'}`}>
                        <td className="px-4 py-3">{idx + 1}</td>
                        <td className="px-4 py-3 font-semibold">{part.part_name}</td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-semibold">
                            {part.quality}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          {part.available ? (
                            <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-bold">
                              ✓ Disponível
                            </span>
                          ) : (
                            <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-xs font-bold">
                              ✗ Indisponível
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold">
                          {part.price ? `${part.price.toFixed(2)} AOA` : 'N/A'}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {!part.available && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-xs bg-orange-50 border-orange-300 text-orange-700 hover:bg-orange-100"
                              onClick={() => {
                                toast.info("Contacte os fornecedores para solicitar esta peça");
                              }}
                            >
                              Solicitar Fornecedor
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-green-50 font-bold border-t-2 border-green-300">
                      <td colSpan="4" className="px-4 py-4 text-right text-lg">
                        TOTAL (Apenas Disponíveis):
                      </td>
                      <td className="px-4 py-4 text-right text-red-600 text-xl">
                        {results.total_price.toFixed(2)} AOA
                      </td>
                      <td></td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {results.unavailable_count > 0 && (
                <div className="mt-4 p-4 bg-red-50 border-2 border-red-200 rounded-lg">
                  <p className="text-red-800 font-semibold">
                    ⚠️ <strong>Partes indisponíveis: {results.unavailable_count}</strong>
                  </p>
                  <p className="text-sm text-red-700 mt-2">
                    Use o botão "Solicitar Fornecedor" para contactar vendedores sobre peças não disponíveis.
                  </p>
                </div>
              )}

              <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-sm text-blue-800">
                  <strong>✓ {results.available_count} peças disponíveis</strong> prontas para orçamento
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Button
                onClick={handleReset}
                variant="outline"
                className="h-12 text-base"
              >
                ← Nova Lista
              </Button>
              <Button
                onClick={handleDownloadPDF}
                disabled={downloadingPDF}
                className="h-12 text-base bg-blue-600 hover:bg-blue-700"
              >
                {downloadingPDF ? "A gerar..." : "📥 Descarregar PDF"}
              </Button>
              <Button
                onClick={handleSendToCart}
                className="h-12 text-base bg-green-600 hover:bg-green-700"
              >
                📤 Enviar para Orçamento
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default BulkUploadModal;
