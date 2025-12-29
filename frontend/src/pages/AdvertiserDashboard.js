import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import axios from "axios";
import { API } from "@/App";

const AdvertiserDashboard = ({ user, token, onLogout }) => {
  const [adZones, setAdZones] = useState([]);
  const [myCampaigns, setMyCampaigns] = useState([]);
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedZone, setSelectedZone] = useState(null);
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [loading, setLoading] = useState(false);
  
  const [purchaseForm, setPurchaseForm] = useState({
    duration_days: 7,
    ad_url: "",
    budget: 0,
    target_regions: [],
    target_car_models: []
  });

  // Duration options with clear pricing
  const durationOptions = [
    { days: 7, label: "1 Semana", price: selectedZone?.price_7_days || 0 },
    { days: 14, label: "2 Semanas", price: selectedZone?.price_14_days || 0 },
    { days: 30, label: "1 Mês", price: selectedZone?.price_30_days || 0 }
  ];
  
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadPreview, setUploadPreview] = useState(null);
  const [uploadedImages, setUploadedImages] = useState([]);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [campaignAnalytics, setCampaignAnalytics] = useState({});
  const [showRenewModal, setShowRenewModal] = useState(false);
  const [renewDuration, setRenewDuration] = useState(7);

  useEffect(() => {
    fetchAdZones();
    fetchMyCampaigns();
  }, []);

  const fetchAdZones = async () => {
    try {
      const response = await axios.get(`${API}/advertiser/ad-zones`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAdZones(response.data);
    } catch (error) {
      toast.error("Erro ao carregar zonas");
    }
  };

  const fetchMyCampaigns = async () => {
    try {
      const response = await axios.get(`${API}/advertiser/campaigns`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMyCampaigns(response.data);
      
      // Fetch analytics for approved campaigns
      for (const campaign of response.data) {
        if (campaign.status === 'aprovado') {
          fetchCampaignAnalytics(campaign.id);
        }
      }
    } catch (error) {
      toast.error("Erro ao carregar campanhas");
    }
  };

  const fetchCampaignAnalytics = async (campaignId) => {
    try {
      const response = await axios.get(`${API}/advertiser/campaigns/${campaignId}/analytics`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCampaignAnalytics(prev => ({ ...prev, [campaignId]: response.data }));
    } catch (error) {
      console.error('Erro ao carregar analytics:', error);
    }
  };

  const openPurchase = (zone) => {
    setSelectedZone(zone);
    setPurchaseForm({ duration_days: 7, ad_url: "", budget: 0, target_regions: [], target_car_models: [] });
    setShowPurchaseModal(true);
  };

  const createCampaign = async () => {
    setLoading(true);
    try {
      const response = await axios.post(
        `${API}/advertiser/campaigns/create`,
        {
          zone_id: selectedZone.id,
          duration_days: purchaseForm.duration_days,
          ad_url: purchaseForm.ad_url
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      toast.success("Campanha criada! Prossiga para o pagamento");
      
      // Open payment link
      if (response.data.payment_link) {
        window.open(response.data.payment_link, '_blank');
      }
      
      setShowPurchaseModal(false);
      
      // For testing: Show mock payment button
      toast.info("Após o pagamento, clique em 'Minhas Campanhas' para fazer upload", { duration: 5000 });
      
      fetchMyCampaigns();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Erro ao criar campanha");
    } finally {
      setLoading(false);
    }
  };

  const confirmPayment = async (campaignId) => {
    try {
      await axios.post(
        `${API}/advertiser/campaigns/${campaignId}/confirm-payment`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success("Pagamento confirmado! Agora pode fazer upload do anúncio");
      fetchMyCampaigns();
    } catch (error) {
      toast.error("Erro ao confirmar pagamento");
    }
  };

  const openUpload = (campaign) => {
    setSelectedCampaign(campaign);
    setUploadFile(null);
    setUploadPreview(null);
    setUploadedImages([]);
    setUploadProgress(0);
    setShowUploadModal(true);
  };

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;

    // Get zone specs
    const zone = adZones.find(z => z.id === selectedCampaign.zone_id);
    const maxSize = (zone?.max_file_size_kb || 300) * 1024;

    const newImages = [];
    for (const file of files) {
      if (file.size > maxSize) {
        toast.error(`${file.name} muito grande! Máximo: ${zone?.max_file_size_kb || 300}KB`);
        continue;
      }
      if (uploadedImages.length + newImages.length >= 5) {
        toast.error('Máximo 5 imagens permitidas');
        break;
      }
      newImages.push(file);
    }

    // Create previews
    newImages.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setUploadedImages(prev => [...prev, { file, preview: reader.result }]);
      };
      reader.readAsDataURL(file);
    });

    // Also set the first image for single upload compatibility
    if (newImages.length > 0 && !uploadFile) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setUploadPreview(reader.result);
        setUploadFile(newImages[0]);
      };
      reader.readAsDataURL(newImages[0]);
    }
  };

  const handleDragDrop = (e) => {
    e.preventDefault();
    const files = e.dataTransfer.files;
    handleFileSelect({ target: { files } });
  };

  const removeUploadedImage = (index) => {
    setUploadedImages(prev => prev.filter((_, i) => i !== index));
  };

  const uploadAd = async () => {
    if (uploadedImages.length === 0 && !uploadFile) {
      toast.error("Selecione pelo menos uma imagem");
      return;
    }

    setLoading(true);
    setUploadProgress(10);
    
    try {
      // If multiple images, use multi-upload endpoint
      if (uploadedImages.length > 1) {
        const formData = new FormData();
        uploadedImages.forEach(img => {
          formData.append('files', img.file);
        });

        setUploadProgress(50);
        await axios.post(
          `${API}/advertiser/campaigns/${selectedCampaign.id}/upload-multiple-images`,
          formData,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'multipart/form-data'
            },
            onUploadProgress: (progressEvent) => {
              const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
              setUploadProgress(50 + progress / 2);
            }
          }
        );
      } else {
        // Single image upload
        const formData = new FormData();
        formData.append('file', uploadFile || uploadedImages[0]?.file);

        setUploadProgress(50);
        await axios.post(
          `${API}/advertiser/campaigns/${selectedCampaign.id}/upload-ad`,
          formData,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'multipart/form-data'
            },
            onUploadProgress: (progressEvent) => {
              const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
              setUploadProgress(50 + progress / 2);
            }
          }
        );
      }

      setUploadProgress(100);
      toast.success("Anúncio submetido para aprovação!");
      setShowUploadModal(false);
      fetchMyCampaigns();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Erro ao fazer upload");
    } finally {
      setLoading(false);
      setUploadProgress(0);
    }
  };

  const openRenew = (campaign) => {
    setSelectedCampaign(campaign);
    setRenewDuration(7);
    setShowRenewModal(true);
  };

  const renewCampaign = async () => {
    setLoading(true);
    try {
      const response = await axios.post(
        `${API}/advertiser/campaigns/${selectedCampaign.id}/renew?duration_days=${renewDuration}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      toast.success("Campanha renovada! Prossiga para o pagamento");
      
      // Open payment link
      if (response.data.payment_link) {
        window.open(response.data.payment_link, '_blank');
      }
      
      setShowRenewModal(false);
      fetchMyCampaigns();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Erro ao renovar campanha");
    } finally {
      setLoading(false);
    }
  };

  const getPrice = (days) => {
    const pricing = { 7: 7500, 14: 14000, 30: 28000 };
    return pricing[days];
  };

  const getStatusColor = (status) => {
    const colors = {
      'aguardando_pagamento': 'bg-yellow-100 text-yellow-700',
      'pagamento_confirmado': 'bg-blue-100 text-blue-700',
      'pendente': 'bg-orange-100 text-orange-700',
      'aprovado': 'bg-green-100 text-green-700',
      'rejeitado': 'bg-red-100 text-red-700',
      'ativo': 'bg-green-100 text-green-700',
      'expirado': 'bg-slate-100 text-slate-700'
    };
    return colors[status] || 'bg-slate-100 text-slate-700';
  };

  const getStatusText = (status) => {
    const texts = {
      'aguardando_pagamento': 'Aguardando Pagamento',
      'pagamento_confirmado': 'Pagamento Confirmado',
      'pendente': 'Pendente Aprovação',
      'aprovado': 'Aprovado',
      'rejeitado': 'Rejeitado',
      'ativo': 'Ativo',
      'expirado': 'Expirado'
    };
    return texts[status] || status;
  };

  // Group zones by marketplace
  const buyerMarketplaceZones = adZones.filter(z => z.marketplace === 'buyer');
  const carMarketplaceZones = adZones.filter(z => z.marketplace === 'car');

  // Get zone type icon
  const getZoneTypeIcon = (type) => {
    const icons = {
      'banner': '🖼️',
      'sidebar': '📊',
      'inline': '📰'
    };
    return icons[type] || '📋';
  };

  // Get zone type label
  const getZoneTypeLabel = (type) => {
    const labels = {
      'banner': 'Banner',
      'sidebar': 'Sidebar',
      'inline': 'Inline'
    };
    return labels[type] || type;
  };

  // Calculate price for duration
  const calculatePrice = (zone, days) => {
    const weeklyPrice = zone.price_per_week || 7500;
    if (days === 7) return weeklyPrice;
    if (days === 14) return Math.round(weeklyPrice * 1.8);
    if (days === 30) return Math.round(weeklyPrice * 3.5);
    return weeklyPrice;
  };

  // Render zone card
  const renderZoneCard = (zone) => (
    <Card key={zone.id} className="p-5 hover:shadow-xl transition-all duration-300 border-l-4 border-l-blue-500 bg-white">
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-lg">{getZoneTypeIcon(zone.zone_type)}</span>
            <h3 className="text-base font-bold text-slate-800">{zone.zone_name}</h3>
          </div>
          <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
            zone.status === 'disponivel' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
          }`}>
            {zone.status === 'disponivel' ? '✓ Disponível' : '✗ Ocupado'}
          </span>
        </div>
        <span className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded font-medium">
          {getZoneTypeLabel(zone.zone_type)}
        </span>
      </div>

      <p className="text-sm text-slate-600 mb-4 line-clamp-2">{zone.description}</p>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="p-2 bg-slate-50 rounded-lg">
          <p className="text-xs text-slate-500">Dimensões</p>
          <p className="font-bold text-slate-800">{zone.width}x{zone.height}px</p>
        </div>
        <div className="p-2 bg-slate-50 rounded-lg">
          <p className="text-xs text-slate-500">Tamanho Máx</p>
          <p className="font-bold text-slate-800">{zone.max_file_size_kb}KB</p>
        </div>
      </div>

      <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-3 mb-4">
        <p className="text-xs text-slate-600 mb-2 font-semibold">💰 Tabela de Preços</p>
        <div className="space-y-1">
          <div className="flex justify-between text-sm">
            <span>7 dias:</span>
            <strong className="text-blue-600">{calculatePrice(zone, 7).toLocaleString()} Kzs</strong>
          </div>
          <div className="flex justify-between text-sm">
            <span>14 dias:</span>
            <strong className="text-blue-600">{calculatePrice(zone, 14).toLocaleString()} Kzs</strong>
          </div>
          <div className="flex justify-between text-sm">
            <span>30 dias:</span>
            <strong className="text-green-600 font-bold">{calculatePrice(zone, 30).toLocaleString()} Kzs</strong>
          </div>
        </div>
      </div>

      <div className="flex gap-2">
        <Button
          onClick={() => openPurchase(zone)}
          disabled={zone.status !== 'disponivel'}
          className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:opacity-50"
        >
          🛒 Comprar Espaço
        </Button>
        <Button
          onClick={() => window.open(`/?preview_zone=${zone.zone_position}`, '_blank')}
          variant="outline"
          className="px-3"
          title="Ver localização no site"
        >
          👁️
        </Button>
      </div>
    </Card>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Header */}
      <header className="bg-white/10 backdrop-blur-lg border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <img 
              src="https://customer-assets.emergentagent.com/job_motorspare-market/artifacts/4kzj2l9t_Bankada_logo.jpg" 
              alt="BANKADA" 
              className="h-10 object-contain rounded"
            />
            <div>
              <h2 className="text-lg font-bold text-white">Portal de Anunciantes</h2>
              <p className="text-sm text-white/60">{user.company_name}</p>
            </div>
          </div>
          <Button onClick={onLogout} variant="outline" className="border-white/20 text-white hover:bg-white/10">
            Sair
          </Button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card className="p-4 bg-gradient-to-br from-blue-500 to-blue-600 text-white">
            <p className="text-sm opacity-80">Zonas Disponíveis</p>
            <p className="text-3xl font-bold">{adZones.filter(z => z.status === 'disponivel').length}</p>
          </Card>
          <Card className="p-4 bg-gradient-to-br from-purple-500 to-purple-600 text-white">
            <p className="text-sm opacity-80">Minhas Campanhas</p>
            <p className="text-3xl font-bold">{myCampaigns.length}</p>
          </Card>
          <Card className="p-4 bg-gradient-to-br from-green-500 to-green-600 text-white">
            <p className="text-sm opacity-80">Campanhas Ativas</p>
            <p className="text-3xl font-bold">{myCampaigns.filter(c => c.status === 'aprovado' || c.status === 'ativo').length}</p>
          </Card>
          <Card className="p-4 bg-gradient-to-br from-amber-500 to-amber-600 text-white">
            <p className="text-sm opacity-80">Pendentes</p>
            <p className="text-3xl font-bold">{myCampaigns.filter(c => c.status === 'pendente' || c.status === 'aguardando_pagamento').length}</p>
          </Card>
        </div>

        {/* Buyer Marketplace Zones */}
        <section className="mb-12">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
              <span className="text-2xl">🔧</span>
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">Marketplace de Peças</h2>
              <p className="text-white/60">Anuncie no mercado de peças auto</p>
            </div>
            <span className="ml-auto px-3 py-1 bg-blue-500/20 text-blue-300 rounded-full text-sm">
              {buyerMarketplaceZones.length} zonas
            </span>
          </div>
          
          {buyerMarketplaceZones.length === 0 ? (
            <Card className="p-8 text-center bg-white/5 border-white/10">
              <p className="text-white/50">Nenhuma zona disponível no momento</p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {buyerMarketplaceZones.map(renderZoneCard)}
            </div>
          )}
        </section>

        {/* Car Marketplace Zones */}
        <section className="mb-12">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center">
              <span className="text-2xl">🚗</span>
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">Marketplace de Carros</h2>
              <p className="text-white/60">Anuncie no mercado de veículos</p>
            </div>
            <span className="ml-auto px-3 py-1 bg-purple-500/20 text-purple-300 rounded-full text-sm">
              {carMarketplaceZones.length} zonas
            </span>
          </div>
          
          {carMarketplaceZones.length === 0 ? (
            <Card className="p-8 text-center bg-white/5 border-white/10">
              <p className="text-white/50">Nenhuma zona disponível no momento</p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {carMarketplaceZones.map(renderZoneCard)}
            </div>
          )}
        </section>

        {/* My Campaigns Section */}
        <section>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center">
              <span className="text-2xl">📊</span>
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">Minhas Campanhas</h2>
              <p className="text-white/60">Gerencie seus anúncios ativos</p>
            </div>
          </div>
          
          {myCampaigns.length === 0 ? (
            <Card className="p-12 text-center bg-white/5 border-white/10">
              <p className="text-white/50">Nenhuma campanha criada ainda</p>
              <p className="text-white/30 text-sm mt-2">Escolha uma zona acima para criar sua primeira campanha</p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {myCampaigns.map((campaign) => {
                const zone = adZones.find(z => z.id === campaign.zone_id);
                return (
                <Card key={campaign.id} className="p-5 bg-white border-l-4" style={{ borderLeftColor: zone?.marketplace === 'car' ? '#8b5cf6' : '#3b82f6' }}>
                  <div className="flex justify-between items-start gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-lg">{zone?.marketplace === 'car' ? '🚗' : '🔧'}</span>
                        <h3 className="text-base font-bold text-slate-800">
                          {zone?.zone_name || 'Zona'}
                        </h3>
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(campaign.status)}`}>
                          {getStatusText(campaign.status)}
                        </span>
                      </div>
                      
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm text-slate-600 mt-3">
                        <div className="p-2 bg-slate-50 rounded">
                          <p className="text-xs text-slate-400">Duração</p>
                          <p className="font-semibold">{campaign.duration_days} dias</p>
                        </div>
                        <div className="p-2 bg-slate-50 rounded">
                          <p className="text-xs text-slate-400">Valor</p>
                          <p className="font-semibold">{campaign.amount_paid?.toLocaleString()} Kzs</p>
                        </div>
                        <div className="p-2 bg-slate-50 rounded">
                          <p className="text-xs text-slate-400">Referência</p>
                          <p className="font-semibold text-xs">{campaign.payment_reference}</p>
                        </div>
                        <div className="p-2 bg-slate-50 rounded">
                          <p className="text-xs text-slate-400">Marketplace</p>
                          <p className="font-semibold">{zone?.marketplace === 'car' ? 'Carros' : 'Peças'}</p>
                        </div>
                      </div>

                      {(campaign.start_date || campaign.end_date) && (
                        <div className="flex gap-4 mt-3 text-sm">
                          {campaign.start_date && (
                            <p><span className="text-slate-400">Início:</span> <strong>{new Date(campaign.start_date).toLocaleDateString('pt-PT')}</strong></p>
                          )}
                          {campaign.end_date && (
                            <p><span className="text-slate-400">Fim:</span> <strong>{new Date(campaign.end_date).toLocaleDateString('pt-PT')}</strong></p>
                          )}
                        </div>
                      )}

                      {campaign.rejection_reason && (
                        <p className="text-red-600 text-sm mt-2"><strong>Razão rejeição:</strong> {campaign.rejection_reason}</p>
                      )}

                      {/* Analytics Section */}
                      {(campaign.status === 'aprovado' || campaign.status === 'ativo') && campaignAnalytics[campaign.id] && (
                        <div className="mt-3 p-3 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg">
                          <h4 className="font-semibold text-sm mb-2 text-slate-800">📊 Estatísticas em Tempo Real</h4>
                          <div className="grid grid-cols-3 gap-3 text-center">
                            <div>
                              <div className="text-2xl font-bold text-blue-600">
                                {campaignAnalytics[campaign.id].impressions || 0}
                              </div>
                              <div className="text-xs text-slate-600">Impressões</div>
                            </div>
                            <div>
                              <div className="text-2xl font-bold text-green-600">
                                {campaignAnalytics[campaign.id].clicks || 0}
                              </div>
                              <div className="text-xs text-slate-600">Cliques</div>
                            </div>
                            <div>
                              <div className="text-2xl font-bold text-purple-600">
                                {campaignAnalytics[campaign.id].ctr?.toFixed(2) || 0}%
                              </div>
                              <div className="text-xs text-slate-600">CTR</div>
                            </div>
                          </div>
                        </div>
                      )}

                      {campaign.ad_image && (
                        <img src={campaign.ad_image} alt="Preview" className="mt-3 w-48 h-auto rounded border" />
                      )}
                    </div>

                    <div className="flex flex-col gap-2">
                      {campaign.status === 'aguardando_pagamento' && (
                        <Button
                          onClick={() => confirmPayment(campaign.id)}
                          size="sm"
                          className="bg-green-600 hover:bg-green-700"
                        >
                          ✓ Simular Pagamento (Teste)
                        </Button>
                      )}
                      
                      {campaign.status === 'pagamento_confirmado' && (
                        <Button
                          onClick={() => openUpload(campaign)}
                          size="sm"
                          className="bg-blue-600 hover:bg-blue-700"
                        >
                          📤 Upload Anúncio
                        </Button>
                      )}

                      {campaign.status === 'aprovado' && (
                        <Button
                          onClick={() => openRenew(campaign)}
                          size="sm"
                          className="bg-purple-600 hover:bg-purple-700"
                        >
                          🔄 Renovar Campanha
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              )})}
            </div>
          )}
        </section>
      </main>

      {/* Purchase Modal */}
      <Dialog open={showPurchaseModal} onOpenChange={setShowPurchaseModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Comprar Espaço Publicitário</DialogTitle>
          </DialogHeader>

          {selectedZone && (
            <div className="space-y-4">
              <div className="p-3 bg-blue-50 rounded-lg">
                <p className="font-semibold">{selectedZone.zone_name}</p>
                <p className="text-sm text-slate-600">{selectedZone.width}x{selectedZone.height}px</p>
              </div>

              <div>
                <Label className="font-semibold">Duração da Campanha</Label>
                <div className="grid grid-cols-3 gap-2 mt-2">
                  {[7, 14, 30].map((days) => (
                    <button
                      key={days}
                      onClick={() => setPurchaseForm({ ...purchaseForm, duration_days: days })}
                      className={`p-3 rounded-lg border-2 text-center transition-all ${
                        purchaseForm.duration_days === days
                          ? 'border-blue-600 bg-blue-50'
                          : 'border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      <div className="font-bold text-lg">{days}</div>
                      <div className="text-xs text-slate-600">dias</div>
                      <div className="text-sm font-bold text-blue-600 mt-1">{getPrice(days)} Kzs</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <Label>URL de Destino (opcional)</Label>
                <Input
                  value={purchaseForm.ad_url}
                  onChange={(e) => setPurchaseForm({ ...purchaseForm, ad_url: e.target.value })}
                  placeholder="https://seusite.com"
                  className="mt-2"
                />
              </div>

              <div>
                <Label>Orçamento Diário (Kzs)</Label>
                <Input
                  type="number"
                  value={purchaseForm.budget}
                  onChange={(e) => setPurchaseForm({ ...purchaseForm, budget: parseInt(e.target.value) })}
                  placeholder="10000"
                  className="mt-2"
                />
                <p className="text-xs text-slate-500 mt-1">Defina quanto deseja gastar por dia</p>
              </div>

              <div>
                <Label>Regiões-Alvo (opcional)</Label>
                <Input
                  value={purchaseForm.target_regions.join(', ')}
                  onChange={(e) => setPurchaseForm({ ...purchaseForm, target_regions: e.target.value.split(',').map(r => r.trim()) })}
                  placeholder="Luanda, Benguela, Huambo"
                  className="mt-2"
                />
                <p className="text-xs text-slate-500 mt-1">Separe regiões por vírgula</p>
              </div>

              <div>
                <Label>Modelos de Carros-Alvo (opcional)</Label>
                <Input
                  value={purchaseForm.target_car_models.join(', ')}
                  onChange={(e) => setPurchaseForm({ ...purchaseForm, target_car_models: e.target.value.split(',').map(m => m.trim()) })}
                  placeholder="Toyota Corolla, Honda Civic, BMW X5"
                  className="mt-2"
                />
                <p className="text-xs text-slate-500 mt-1">Separe modelos por vírgula</p>
              </div>

              <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                <div className="flex justify-between items-center">
                  <span className="font-semibold">Total a Pagar:</span>
                  <span className="text-2xl font-bold text-green-600">
                    {getPrice(purchaseForm.duration_days)} Kzs
                  </span>
                </div>
              </div>

              <Button
                onClick={createCampaign}
                disabled={loading}
                className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-lg"
              >
                {loading ? "A processar..." : "💳 Prosseguir para Pagamento"}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Upload Modal */}
      <Dialog open={showUploadModal} onOpenChange={setShowUploadModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Upload de Anúncio</DialogTitle>
          </DialogHeader>

          {selectedCampaign && (
            <div className="space-y-4">
              {(() => {
                const zone = adZones.find(z => z.id === selectedCampaign.zone_id);
                return (
                  <>
                    <div className="p-3 bg-blue-50 rounded-lg">
                      <p className="font-semibold">{zone?.zone_name}</p>
                      <p className="text-sm text-slate-600">
                        Dimensões: {zone?.width}x{zone?.height}px | Máximo: {zone?.max_file_size_kb}KB por imagem
                      </p>
                      <p className="text-xs text-slate-500 mt-1">Pode enviar até 5 imagens</p>
                    </div>

                    {/* Drag and Drop Area */}
                    <div
                      className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-400 transition-colors cursor-pointer"
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={handleDragDrop}
                      onClick={() => document.getElementById('ad-file-input').click()}
                    >
                      <input
                        id="ad-file-input"
                        type="file"
                        accept="image/jpeg,image/jpg,image/png"
                        onChange={handleFileSelect}
                        multiple
                        className="hidden"
                      />
                      <div className="text-4xl mb-2">📷</div>
                      <p className="text-blue-600 font-medium">Clique ou arraste imagens aqui</p>
                      <p className="text-xs text-gray-500 mt-1">JPG, PNG • Máximo {zone?.max_file_size_kb}KB cada</p>
                    </div>

                    {/* Upload Progress */}
                    {uploadProgress > 0 && uploadProgress < 100 && (
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${uploadProgress}%` }}
                        ></div>
                        <p className="text-xs text-gray-500 text-center mt-1">Enviando... {uploadProgress}%</p>
                      </div>
                    )}

                    {/* Multiple Images Preview */}
                    {uploadedImages.length > 0 && (
                      <div className="p-4 bg-slate-50 rounded-lg">
                        <h3 className="font-bold mb-3">Imagens Selecionadas ({uploadedImages.length}/5)</h3>
                        <div className="grid grid-cols-5 gap-2">
                          {uploadedImages.map((img, idx) => (
                            <div key={idx} className="relative group">
                              <img
                                src={img.preview}
                                alt={`Preview ${idx + 1}`}
                                className="w-full h-20 object-cover rounded border"
                              />
                              <button
                                onClick={() => removeUploadedImage(idx)}
                                className="absolute top-1 right-1 bg-red-500 text-white w-5 h-5 rounded-full text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                              >
                                ✕
                              </button>
                              {idx === 0 && (
                                <span className="absolute bottom-1 left-1 bg-blue-600 text-white text-xs px-1 rounded">
                                  Principal
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Single Image Preview (fallback) */}
                    {uploadedImages.length === 0 && uploadPreview && (
                      <div className="p-4 bg-slate-50 rounded-lg">
                        <h3 className="font-bold mb-3">Pré-visualização</h3>
                        <div className="flex justify-center">
                          <img
                            src={uploadPreview}
                            alt="Preview"
                            style={{
                              width: `${zone?.width}px`,
                              height: `${zone?.height}px`,
                              objectFit: 'contain'
                            }}
                            className="border-2 border-dashed border-blue-400 rounded"
                          />
                        </div>
                      </div>
                    )}

                    <Button
                      onClick={uploadAd}
                      disabled={(uploadedImages.length === 0 && !uploadFile) || loading}
                      className="w-full bg-green-600 hover:bg-green-700 h-12"
                    >
                      {loading ? `Enviando... ${uploadProgress}%` : "✓ Submeter para Aprovação"}
                    </Button>
                  </>
                );
              })()}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Renew Modal */}
      <Dialog open={showRenewModal} onOpenChange={setShowRenewModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Renovar Campanha</DialogTitle>
          </DialogHeader>

          {selectedCampaign && (
            <div className="space-y-4">
              <div className="p-3 bg-purple-50 rounded-lg">
                <p className="font-semibold text-purple-900">
                  {adZones.find(z => z.id === selectedCampaign.zone_id)?.zone_name || 'Zona'}
                </p>
                <p className="text-sm text-purple-700">Renove esta campanha para continuar a aparecer</p>
              </div>

              <div>
                <Label className="font-semibold">Duração da Renovação</Label>
                <div className="grid grid-cols-3 gap-2 mt-2">
                  {[7, 14, 30].map((days) => (
                    <button
                      key={days}
                      onClick={() => setRenewDuration(days)}
                      className={`p-3 rounded-lg border-2 text-center transition-all ${
                        renewDuration === days
                          ? 'border-purple-600 bg-purple-50'
                          : 'border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      <div className="font-bold text-lg">{days}</div>
                      <div className="text-xs text-slate-600">dias</div>
                      <div className="text-sm font-bold text-purple-600 mt-1">{getPrice(days)} Kzs</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
                <div className="flex justify-between items-center">
                  <span className="font-semibold">Total a Pagar:</span>
                  <span className="text-2xl font-bold text-purple-600">
                    {getPrice(renewDuration)} Kzs
                  </span>
                </div>
              </div>

              <div className="text-sm text-slate-600 bg-blue-50 p-3 rounded">
                <p>ℹ️ <strong>Nota:</strong> Uma nova campanha será criada com o mesmo anúncio. Após o pagamento, ela entrará em vigor automaticamente.</p>
              </div>

              <Button
                onClick={renewCampaign}
                disabled={loading}
                className="w-full h-12 bg-purple-600 hover:bg-purple-700 text-lg"
              >
                {loading ? "A processar..." : "🔄 Confirmar Renovação"}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdvertiserDashboard;
