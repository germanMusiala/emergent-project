import { useState, useEffect, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "react-hot-toast";

const API = process.env.REACT_APP_BACKEND_URL || "http://localhost:8001";

function AdPreviewPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const canvasRef = useRef(null);
  
  const [zoneId, setZoneId] = useState(searchParams.get("zone"));
  const [adImage, setAdImage] = useState(null);
  const [zoneSpecs, setZoneSpecs] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Drag and resize state
  const [adPosition, setAdPosition] = useState({ x: 100, y: 100 });
  const [adSize, setAdSize] = useState({ width: 300, height: 250 });
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (zoneId) {
      fetchZoneSpecs();
    }
  }, [zoneId]);

  const fetchZoneSpecs = async () => {
    try {
      const response = await axios.get(`${API}/api/ad-specs?zone=${zoneId}`);
      setZoneSpecs(response.data);
      setAdSize({
        width: response.data.width,
        height: response.data.height
      });
      setLoading(false);
    } catch (error) {
      toast.error("Erro ao carregar especificações da zona");
      setLoading(false);
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      setAdImage(event.target.result);
      renderPreview(event.target.result);
    };
    reader.readAsDataURL(file);
  };

  const renderPreview = (imageData = adImage) => {
    if (!canvasRef.current || !imageData) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    // Set canvas size (mock website preview)
    canvas.width = 1200;
    canvas.height = 800;
    
    // Draw mock website background
    ctx.fillStyle = '#f8f9fa';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw mock header
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(0, 0, canvas.width, 80);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px Inter';
    ctx.fillText('BANKADA - Mercado de Peças', 40, 50);
    
    // Draw mock content areas
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(40, 120, 300, 200);
    ctx.fillRect(380, 120, 780, 200);
    ctx.fillRect(40, 360, 1120, 400);
    
    // Load and draw ad image at current position
    const img = new Image();
    img.onload = () => {
      // Draw shadow
      ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetX = 2;
      ctx.shadowOffsetY = 2;
      
      // Draw ad image
      ctx.drawImage(
        img,
        adPosition.x,
        adPosition.y,
        adSize.width,
        adSize.height
      );
      
      // Reset shadow
      ctx.shadowColor = 'transparent';
      
      // Draw border around ad
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 3;
      ctx.strokeRect(adPosition.x, adPosition.y, adSize.width, adSize.height);
      
      // Draw resize handle
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(
        adPosition.x + adSize.width - 10,
        adPosition.y + adSize.height - 10,
        20,
        20
      );
    };
    img.src = imageData;
  };

  useEffect(() => {
    if (adImage) {
      renderPreview();
    }
  }, [adPosition, adSize, adImage]);

  const handleCanvasMouseDown = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    // Check if clicking resize handle
    if (
      x >= adPosition.x + adSize.width - 10 &&
      x <= adPosition.x + adSize.width + 10 &&
      y >= adPosition.y + adSize.height - 10 &&
      y <= adPosition.y + adSize.height + 10
    ) {
      setIsResizing(true);
      setDragStart({ x, y });
    }
    // Check if clicking ad area
    else if (
      x >= adPosition.x &&
      x <= adPosition.x + adSize.width &&
      y >= adPosition.y &&
      y <= adPosition.y + adSize.height
    ) {
      setIsDragging(true);
      setDragStart({ x: x - adPosition.x, y: y - adPosition.y });
    }
  };

  const handleCanvasMouseMove = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    if (isDragging) {
      setAdPosition({
        x: Math.max(0, Math.min(x - dragStart.x, canvas.width - adSize.width)),
        y: Math.max(0, Math.min(y - dragStart.y, canvas.height - adSize.height))
      });
    } else if (isResizing) {
      const newWidth = Math.max(100, x - adPosition.x);
      const newHeight = Math.max(100, y - adPosition.y);
      setAdSize({ width: newWidth, height: newHeight });
    }
  };

  const handleCanvasMouseUp = () => {
    setIsDragging(false);
    setIsResizing(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-slate-800">
              🎨 Pré-visualização de Anúncio
            </h1>
            <p className="text-slate-600 mt-2">
              Zona: {zoneSpecs?.zone_name} ({zoneSpecs?.width}x{zoneSpecs?.height}px)
            </p>
          </div>
          <Button onClick={() => navigate(-1)} variant="outline">
            ← Voltar
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Canvas Preview */}
          <Card className="lg:col-span-2 p-6">
            <h3 className="font-bold text-lg mb-4">Visualização Interativa</h3>
            <div className="border-2 border-slate-300 rounded-lg overflow-hidden">
              <canvas
                ref={canvasRef}
                onMouseDown={handleCanvasMouseDown}
                onMouseMove={handleCanvasMouseMove}
                onMouseUp={handleCanvasMouseUp}
                onMouseLeave={handleCanvasMouseUp}
                className="w-full cursor-move"
                style={{ maxHeight: '600px' }}
              />
            </div>
            <div className="mt-4 text-sm text-slate-600">
              <p>💡 <strong>Arrastar:</strong> Clique e arraste o anúncio</p>
              <p>💡 <strong>Redimensionar:</strong> Arraste o canto inferior direito</p>
            </div>
          </Card>

          {/* Controls */}
          <Card className="p-6">
            <h3 className="font-bold text-lg mb-4">Controlos</h3>
            
            <div className="space-y-4">
              {/* Upload */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Carregar Imagem
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                />
              </div>

              {/* Position */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Posição
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs text-slate-600">X:</label>
                    <input
                      type="number"
                      value={Math.round(adPosition.x)}
                      onChange={(e) => setAdPosition({...adPosition, x: parseInt(e.target.value) || 0})}
                      className="w-full px-2 py-1 border rounded text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-600">Y:</label>
                    <input
                      type="number"
                      value={Math.round(adPosition.y)}
                      onChange={(e) => setAdPosition({...adPosition, y: parseInt(e.target.value) || 0})}
                      className="w-full px-2 py-1 border rounded text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Size */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Tamanho
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs text-slate-600">Largura:</label>
                    <input
                      type="number"
                      value={Math.round(adSize.width)}
                      onChange={(e) => setAdSize({...adSize, width: parseInt(e.target.value) || 100})}
                      className="w-full px-2 py-1 border rounded text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-600">Altura:</label>
                    <input
                      type="number"
                      value={Math.round(adSize.height)}
                      onChange={(e) => setAdSize({...adSize, height: parseInt(e.target.value) || 100})}
                      className="w-full px-2 py-1 border rounded text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Reset */}
              <Button
                onClick={() => {
                  setAdPosition({ x: 100, y: 100 });
                  setAdSize({
                    width: zoneSpecs?.width || 300,
                    height: zoneSpecs?.height || 250
                  });
                }}
                variant="outline"
                className="w-full"
              >
                🔄 Restaurar Tamanho Original
              </Button>

              {/* Specs Info */}
              {zoneSpecs && (
                <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                  <h4 className="font-semibold text-sm text-blue-900 mb-2">Especificações da Zona</h4>
                  <ul className="text-xs text-blue-800 space-y-1">
                    <li>📏 Dimensões: {zoneSpecs.width}x{zoneSpecs.height}px</li>
                    <li>💾 Tamanho Máx: {zoneSpecs.maxMB}MB</li>
                    <li>📁 Formatos: {zoneSpecs.format.join(', ')}</li>
                    <li>💰 Preço/Semana: {zoneSpecs.price_per_week} Kzs</li>
                  </ul>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default AdPreviewPage;
