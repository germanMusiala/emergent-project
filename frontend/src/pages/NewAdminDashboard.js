import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import axios from "axios";
import { API } from "@/App";

const NewAdminDashboard = ({ user, token, onLogout }) => {
  const [activeTab, setActiveTab] = useState("anuncios");
  const [loading, setLoading] = useState(false);
  
  // Ad Zones State
  const [adZones, setAdZones] = useState([]);
  const [pendingCampaigns, setPendingCampaigns] = useState([]);
  const [showAdZoneModal, setShowAdZoneModal] = useState(false);
  const [showAdUploadModal, setShowAdUploadModal] = useState(false);
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [selectedZone, setSelectedZone] = useState(null);
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [adUploadForm, setAdUploadForm] = useState({
    advertiser_name: "",
    advertiser_contact: "",
    ad_url: "",
    file: null,
    preview: null
  });
  const [adZoneForm, setAdZoneForm] = useState({
    zone_name: "",
    zone_position: "",
    price_per_week: 7500
  });
  
  // Theme State
  const [theme, setTheme] = useState({
    primary_color: "#dc2626",
    secondary_color: "#1e40af",
    logo_url: "",
    font_family: "Inter"
  });
  
  // Content State
  const [content, setContent] = useState({
    home_title: "BANKADA - Mercado Digital de Peças Auto",
    tagline: "Encontre as melhores peças para o seu carro",
    banner_images: [],
    footer_text: "© 2025 BANKADA. Todos os direitos reservados."
  });
  
  // Delivery Zones State
  const [deliveryZones, setDeliveryZones] = useState([]);
  const [showDeliveryModal, setShowDeliveryModal] = useState(false);
  const [deliveryForm, setDeliveryForm] = useState({
    zone_name: "",
    delivery_price: 0
  });
  
  // Existing features state
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [parts, setParts] = useState([]);
  const [transactions, setTransactions] = useState([]);

  // Session timeout check
  useEffect(() => {
    const checkSession = () => {
      const expiryTime = localStorage.getItem("admin_session_expiry");
      if (expiryTime && Date.now() > parseInt(expiryTime)) {
        toast.error("Sessão expirada. Por favor, faça login novamente.");
        handleLogout();
      }
    };

    // Check every minute
    const interval = setInterval(checkSession, 60000);
    checkSession(); // Check immediately

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        fetchAdZones(),
        fetchPendingCampaigns(),
        fetchTheme(),
        fetchContent(),
        fetchDeliveryZones(),
        fetchStats(),
        fetchUsers(),
        fetchParts(),
        fetchTransactions()
      ]);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("admin_token");
    localStorage.removeItem("admin_user");
    localStorage.removeItem("admin_session_expiry");
    onLogout();
  };

  // ============================================================================
  // AD ZONES FUNCTIONS
  // ============================================================================
  
  const fetchAdZones = async () => {
    try {
      const response = await axios.get(`${API}/admin/ad-zones`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAdZones(response.data);
    } catch (error) {
      console.error("Error fetching ad zones:", error);
    }
  };

  const fetchPendingCampaigns = async () => {
    try {
      const response = await axios.get(`${API}/admin/campaigns/pending`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPendingCampaigns(response.data);
    } catch (error) {
      console.error("Error fetching pending campaigns:", error);
    }
  };

  const openApprovalModal = (campaign) => {
    setSelectedCampaign(campaign);
    setRejectionReason("");
    setShowApprovalModal(true);
  };

  const approveCampaign = async () => {
    try {
      await axios.post(
        `${API}/admin/campaigns/approve`,
        {
          campaign_id: selectedCampaign.id,
          status: "aprovado"
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      toast.success("Campanha aprovada! Anúncio está agora ativo.");
      setShowApprovalModal(false);
      fetchPendingCampaigns();
      fetchAdZones();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Erro ao aprovar campanha");
    }
  };

  const rejectCampaign = async () => {
    if (!rejectionReason.trim()) {
      toast.error("Por favor, forneça uma razão para a rejeição");
      return;
    }

    try {
      await axios.post(
        `${API}/admin/campaigns/approve`,
        {
          campaign_id: selectedCampaign.id,
          status: "rejeitado",
          rejection_reason: rejectionReason
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      toast.success("Campanha rejeitada. Anunciante será notificado.");
      setShowApprovalModal(false);
      fetchPendingCampaigns();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Erro ao rejeitar campanha");
    }
  };

  const createAdZone = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/admin/ad-zones`, adZoneForm, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Zona de anúncio criada!");
      setShowAdZoneModal(false);
      setAdZoneForm({ zone_name: "", zone_position: "", price_per_week: 7500 });
      fetchAdZones();
    } catch (error) {
      toast.error("Erro ao criar zona");
    }
  };

  const updateAdApproval = async (zoneId, status) => {
    try {
      await axios.patch(`${API}/admin/ad-zones/${zoneId}/approval?status=${status}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success(`Anúncio ${status}!`);
      fetchAdZones();
    } catch (error) {
      toast.error("Erro ao atualizar status");
    }
  };

  const deleteAdZone = async (zoneId) => {
    if (!window.confirm("Tem certeza que deseja eliminar esta zona?")) return;
    
    try {
      await axios.delete(`${API}/admin/ad-zones/${zoneId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Zona eliminada!");
      fetchAdZones();
    } catch (error) {
      toast.error("Erro ao eliminar zona");
    }
  };

  const openAdUpload = (zone) => {
    setSelectedZone(zone);
    setAdUploadForm({
      advertiser_name: zone.advertiser_name || "",
      advertiser_contact: zone.advertiser_contact || "",
      ad_url: zone.ad_url || "",
      file: null,
      preview: zone.ad_image || null
    });
    setShowAdUploadModal(true);
  };

  const handleAdFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    if (!validTypes.includes(file.type)) {
      toast.error("Apenas JPG ou PNG permitidos");
      return;
    }

    // Validate file size
    const fileSizeKB = file.size / 1024;
    if (fileSizeKB > selectedZone.max_file_size_kb) {
      toast.error(`Arquivo muito grande! Máximo: ${selectedZone.max_file_size_kb}KB. Seu arquivo: ${fileSizeKB.toFixed(0)}KB`);
      return;
    }

    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setAdUploadForm({
        ...adUploadForm,
        file: file,
        preview: reader.result
      });
    };
    reader.readAsDataURL(file);
  };

  const uploadAdToZone = async (e) => {
    e.preventDefault();
    
    if (!adUploadForm.file) {
      toast.error("Por favor selecione uma imagem");
      return;
    }

    try {
      const formData = new FormData();
      formData.append('file', adUploadForm.file);
      formData.append('advertiser_name', adUploadForm.advertiser_name);
      formData.append('advertiser_contact', adUploadForm.advertiser_contact);
      formData.append('ad_url', adUploadForm.ad_url);

      await axios.post(`${API}/admin/ad-zones/${selectedZone.id}/upload-ad`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });

      toast.success("Anúncio carregado com sucesso!");
      setShowAdUploadModal(false);
      fetchAdZones();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Erro ao carregar anúncio");
    }
  };

  // ============================================================================
  // THEME FUNCTIONS
  // ============================================================================
  
  const fetchTheme = async () => {
    try {
      const response = await axios.get(`${API}/admin/theme`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTheme(response.data);
    } catch (error) {
      console.error("Error fetching theme:", error);
    }
  };

  const updateTheme = async () => {
    try {
      await axios.patch(`${API}/admin/theme`, theme, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Tema atualizado!");
    } catch (error) {
      toast.error("Erro ao atualizar tema");
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await axios.post(`${API}/admin/theme/upload-logo`, formData, {
        headers: { 
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data"
        }
      });
      setTheme({ ...theme, logo_url: response.data.logo_url });
      toast.success("Logotipo carregado!");
    } catch (error) {
      toast.error("Erro ao carregar logotipo");
    }
  };

  // ============================================================================
  // CONTENT FUNCTIONS
  // ============================================================================
  
  const fetchContent = async () => {
    try {
      const response = await axios.get(`${API}/admin/content`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setContent(response.data);
    } catch (error) {
      console.error("Error fetching content:", error);
    }
  };

  const updateContent = async () => {
    try {
      await axios.patch(`${API}/admin/content`, content, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Conteúdo atualizado!");
    } catch (error) {
      toast.error("Erro ao atualizar conteúdo");
    }
  };

  const handleBannerUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await axios.post(`${API}/admin/content/upload-banner`, formData, {
        headers: { 
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data"
        }
      });
      toast.success("Banner carregado!");
      fetchContent();
    } catch (error) {
      toast.error("Erro ao carregar banner");
    }
  };

  const deleteBanner = async (index) => {
    if (!window.confirm("Eliminar este banner?")) return;
    
    try {
      await axios.delete(`${API}/admin/content/banner/${index}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Banner eliminado!");
      fetchContent();
    } catch (error) {
      toast.error("Erro ao eliminar banner");
    }
  };

  // ============================================================================
  // DELIVERY ZONES FUNCTIONS
  // ============================================================================
  
  const fetchDeliveryZones = async () => {
    try {
      const response = await axios.get(`${API}/admin/delivery-zones`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDeliveryZones(response.data);
    } catch (error) {
      console.error("Error fetching delivery zones:", error);
    }
  };

  const createDeliveryZone = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/admin/delivery-zones`, deliveryForm, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Zona de entrega criada!");
      setShowDeliveryModal(false);
      setDeliveryForm({ zone_name: "", delivery_price: 0 });
      fetchDeliveryZones();
    } catch (error) {
      toast.error("Erro ao criar zona");
    }
  };

  const deleteDeliveryZone = async (zoneId) => {
    if (!window.confirm("Eliminar esta zona de entrega?")) return;
    
    try {
      await axios.delete(`${API}/admin/delivery-zones/${zoneId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Zona eliminada!");
      fetchDeliveryZones();
    } catch (error) {
      toast.error("Erro ao eliminar zona");
    }
  };

  // ============================================================================
  // EXISTING FEATURES FUNCTIONS
  // ============================================================================
  
  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API}/admin/stats`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStats(response.data);
    } catch (error) {
      console.error("Error fetching stats:", error);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await axios.get(`${API}/admin/users`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUsers(response.data);
    } catch (error) {
      console.error("Error fetching users:", error);
    }
  };

  const fetchParts = async () => {
    try {
      const response = await axios.get(`${API}/car-parts`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setParts(response.data);
    } catch (error) {
      console.error("Error fetching parts:", error);
    }
  };

  const fetchTransactions = async () => {
    try {
      const response = await axios.get(`${API}/transactions`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTransactions(response.data);
    } catch (error) {
      console.error("Error fetching transactions:", error);
    }
  };

  const handlePartApproval = async (partId, status) => {
    try {
      await axios.patch(`${API}/car-parts/${partId}/status?status=${status}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success(`Peça ${status}!`);
      fetchParts();
    } catch (error) {
      toast.error("Erro ao atualizar status");
    }
  };

  const buyers = users.filter(u => u.role === "buyer");
  const storeOwners = users.filter(u => u.role === "store_owner");

  if (loading && !stats) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="bg-white shadow-md border-b sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-800">Painel de Administração</h1>
              <p className="text-xs text-slate-600">{user.email}</p>
            </div>
          </div>
          <Button onClick={handleLogout} variant="outline" className="text-red-600 hover:text-red-700">
            🚪 Sair
          </Button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-7 mb-8">
            <TabsTrigger value="anuncios">📢 Anúncios</TabsTrigger>
            <TabsTrigger value="tema">🎨 Tema</TabsTrigger>
            <TabsTrigger value="conteudo">📝 Conteúdo</TabsTrigger>
            <TabsTrigger value="entregas">🚚 Entregas</TabsTrigger>
            <TabsTrigger value="utilizadores">👥 Utilizadores</TabsTrigger>
            <TabsTrigger value="pecas">🔧 Peças</TabsTrigger>
            <TabsTrigger value="transacoes">💰 Transações</TabsTrigger>
          </TabsList>

          {/* 1️⃣ GESTÃO DE ANÚNCIOS */}
          <TabsContent value="anuncios">
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-slate-800">Gestão de Anúncios</h2>
              </div>

              {/* Pending Campaigns Section */}
              {pendingCampaigns.length > 0 && (
                <div className="mb-8">
                  <h3 className="text-xl font-bold text-orange-700 mb-4">
                    ⏳ Campanhas Pendentes de Aprovação ({pendingCampaigns.length})
                  </h3>
                  
                  <div className="grid grid-cols-1 gap-4">
                    {pendingCampaigns.map((campaign) => {
                      const zone = adZones.find(z => z.id === campaign.zone_id);
                      return (
                        <Card key={campaign.id} className="p-6 border-2 border-orange-200 bg-orange-50">
                          <div className="flex gap-4">
                            {/* Ad Preview */}
                            {campaign.ad_image && (
                              <div className="flex-shrink-0">
                                <img
                                  src={campaign.ad_image}
                                  alt="Preview"
                                  style={{
                                    width: zone ? `${Math.min(zone.width, 300)}px` : '300px',
                                    height: 'auto'
                                  }}
                                  className="rounded border-2 border-orange-300 shadow-lg"
                                />
                              </div>
                            )}
                            
                            {/* Campaign Info */}
                            <div className="flex-1">
                              <h4 className="text-lg font-bold text-slate-800 mb-2">
                                {zone?.zone_name || 'Zona Desconhecida'}
                              </h4>
                              
                              <div className="space-y-1 text-sm text-slate-700">
                                <p><strong>Campanha ID:</strong> {campaign.id}</p>
                                <p><strong>Duração:</strong> {campaign.duration_days} dias</p>
                                <p><strong>Valor Pago:</strong> {campaign.amount_paid} Kzs</p>
                                <p><strong>Referência Pagamento:</strong> {campaign.payment_reference}</p>
                                {campaign.ad_url && (
                                  <p><strong>URL Destino:</strong> <a href={campaign.ad_url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">{campaign.ad_url}</a></p>
                                )}
                                <p><strong>Data Submissão:</strong> {new Date(campaign.created_at).toLocaleString('pt-PT')}</p>
                              </div>

                              {zone && (
                                <div className="mt-3 p-2 bg-blue-50 rounded text-xs">
                                  <strong>Specs:</strong> {zone.width}x{zone.height}px | Max: {zone.max_file_size_kb}KB
                                </div>
                              )}
                            </div>
                            
                            {/* Action Buttons */}
                            <div className="flex flex-col gap-2 min-w-[140px]">
                              <Button
                                onClick={() => openApprovalModal(campaign)}
                                className="bg-green-600 hover:bg-green-700 w-full"
                              >
                                ✓ Aprovar
                              </Button>
                              <Button
                                onClick={() => {
                                  setSelectedCampaign(campaign);
                                  setRejectionReason("");
                                  setShowApprovalModal(true);
                                }}
                                variant="outline"
                                className="text-red-600 border-red-600 hover:bg-red-50 w-full"
                              >
                                ✗ Rejeitar
                              </Button>
                            </div>
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Ad Zones Section */}
              <div>
                <h3 className="text-xl font-bold text-slate-800 mb-4">7 Zonas Fixas</h3>
                <div className="grid grid-cols-1 gap-4">
                {adZones.map((zone) => (
                  <Card key={zone.id} className="p-6">
                    <div className="flex justify-between items-start gap-4">
                      <div className="flex-1">
                        <h3 className="text-lg font-bold text-slate-800">{zone.zone_name}</h3>
                        <p className="text-sm text-slate-600 mt-1">{zone.description}</p>
                        
                        {/* Specs */}
                        <div className="mt-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                          <h4 className="font-semibold text-blue-900 mb-2">📐 Especificações Técnicas</h4>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                            <div>
                              <span className="text-slate-600">Dimensões:</span>
                              <p className="font-bold text-slate-800">{zone.width}x{zone.height}px</p>
                            </div>
                            <div>
                              <span className="text-slate-600">Tamanho Máx:</span>
                              <p className="font-bold text-slate-800">{zone.max_file_size_kb}KB</p>
                            </div>
                            <div>
                              <span className="text-slate-600">Formatos:</span>
                              <p className="font-bold text-slate-800">{zone.allowed_formats.join(', ')}</p>
                            </div>
                            <div>
                              <span className="text-slate-600">Preço/Semana:</span>
                              <p className="font-bold text-blue-600">{zone.price_per_week} Kzs</p>
                            </div>
                          </div>
                        </div>
                        
                        {zone.advertiser_name && (
                          <div className="mt-4 p-3 bg-slate-50 rounded">
                            <p className="text-sm"><strong>Anunciante:</strong> {zone.advertiser_name}</p>
                            <p className="text-sm"><strong>Contacto:</strong> {zone.advertiser_contact}</p>
                            {zone.ad_image && (
                              <img 
                                src={zone.ad_image} 
                                alt="Anúncio" 
                                style={{ width: `${Math.min(zone.width, 300)}px`, height: 'auto' }}
                                className="mt-2 rounded border-2 border-slate-300"
                              />
                            )}
                          </div>
                        )}
                      </div>
                      
                      <div className="flex flex-col gap-2 min-w-[150px]">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold text-center ${
                          zone.status === "ocupado" ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"
                        }`}>
                          {zone.status === "ocupado" ? "Ocupado" : "Disponível"}
                        </span>
                        
                        <Button
                          onClick={() => openAdUpload(zone)}
                          size="sm"
                          className="bg-blue-600 hover:bg-blue-700 w-full"
                        >
                          📤 {zone.ad_image ? 'Alterar' : 'Carregar'} Anúncio
                        </Button>
                        
                        {zone.ad_image && (
                          <Button
                            onClick={() => updateAdApproval(zone.id, zone.approval_status === "aprovado" ? "rejeitado" : "aprovado")}
                            size="sm"
                            variant="outline"
                            className="w-full"
                          >
                            {zone.approval_status === "aprovado" ? "Desativar" : "Ativar"}
                          </Button>
                        )}
                      </div>
                    </div>
                  </Card>
                ))}
                
                {adZones.length === 0 && (
                  <Card className="p-12 text-center">
                    <p className="text-slate-500">Nenhuma zona de anúncio encontrada</p>
                  </Card>
                )}
              </div>
            </div>
          </div>
        </TabsContent>

          {/* 2️⃣ EDITOR DE TEMA */}
          <TabsContent value="tema">
            <Card className="p-6">
              <h2 className="text-2xl font-bold text-slate-800 mb-6">Editor de Tema</h2>
              
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <Label className="text-base font-semibold">Cor Primária</Label>
                    <div className="flex gap-3 mt-2">
                      <input
                        type="color"
                        value={theme.primary_color}
                        onChange={(e) => setTheme({ ...theme, primary_color: e.target.value })}
                        className="w-20 h-12 rounded cursor-pointer"
                      />
                      <Input 
                        value={theme.primary_color}
                        onChange={(e) => setTheme({ ...theme, primary_color: e.target.value })}
                        className="flex-1"
                      />
                    </div>
                  </div>

                  <div>
                    <Label className="text-base font-semibold">Cor Secundária</Label>
                    <div className="flex gap-3 mt-2">
                      <input
                        type="color"
                        value={theme.secondary_color}
                        onChange={(e) => setTheme({ ...theme, secondary_color: e.target.value })}
                        className="w-20 h-12 rounded cursor-pointer"
                      />
                      <Input 
                        value={theme.secondary_color}
                        onChange={(e) => setTheme({ ...theme, secondary_color: e.target.value })}
                        className="flex-1"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <Label className="text-base font-semibold">Família Tipográfica</Label>
                  <select
                    value={theme.font_family}
                    onChange={(e) => setTheme({ ...theme, font_family: e.target.value })}
                    className="w-full mt-2 px-4 py-3 border border-slate-300 rounded-md"
                  >
                    <option value="Inter">Inter</option>
                    <option value="Roboto">Roboto</option>
                    <option value="Open Sans">Open Sans</option>
                    <option value="Lato">Lato</option>
                    <option value="Poppins">Poppins</option>
                    <option value="Montserrat">Montserrat</option>
                  </select>
                </div>

                <div>
                  <Label className="text-base font-semibold">Logotipo</Label>
                  {theme.logo_url && (
                    <img src={theme.logo_url} alt="Logo" className="mt-2 h-20 object-contain bg-slate-100 p-2 rounded" />
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="mt-2 block w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                </div>

                <Button onClick={updateTheme} className="w-full bg-blue-600 hover:bg-blue-700 h-12 text-lg">
                  💾 Salvar Configurações de Tema
                </Button>
              </div>
            </Card>
          </TabsContent>

          {/* 3️⃣ CONTROLE DE CONTEÚDO */}
          <TabsContent value="conteudo">
            <Card className="p-6">
              <h2 className="text-2xl font-bold text-slate-800 mb-6">Controle de Conteúdo</h2>
              
              <div className="space-y-6">
                <div>
                  <Label className="text-base font-semibold">Título da Página Inicial</Label>
                  <Input
                    value={content.home_title}
                    onChange={(e) => setContent({ ...content, home_title: e.target.value })}
                    className="mt-2 h-12 text-base"
                    placeholder="Ex: BANKADA - Mercado Digital"
                  />
                </div>

                <div>
                  <Label className="text-base font-semibold">Slogan (Tagline)</Label>
                  <Input
                    value={content.tagline}
                    onChange={(e) => setContent({ ...content, tagline: e.target.value })}
                    className="mt-2 h-12 text-base"
                    placeholder="Ex: Encontre as melhores peças"
                  />
                </div>

                <div>
                  <Label className="text-base font-semibold">Texto do Rodapé</Label>
                  <textarea
                    value={content.footer_text}
                    onChange={(e) => setContent({ ...content, footer_text: e.target.value })}
                    className="mt-2 w-full px-4 py-3 border border-slate-300 rounded-md min-h-[100px]"
                    placeholder="Texto do rodapé..."
                  />
                </div>

                <div>
                  <Label className="text-base font-semibold">Imagens do Banner</Label>
                  <div className="mt-2 grid grid-cols-3 gap-4">
                    {content.banner_images.map((img, index) => (
                      <div key={index} className="relative">
                        <img src={img} alt={`Banner ${index + 1}`} className="w-full h-32 object-cover rounded" />
                        <Button
                          onClick={() => deleteBanner(index)}
                          size="sm"
                          variant="outline"
                          className="absolute top-2 right-2 bg-white text-red-600"
                        >
                          ✕
                        </Button>
                      </div>
                    ))}
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleBannerUpload}
                    className="mt-3 block w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-green-50 file:text-green-700 hover:file:bg-green-100"
                  />
                </div>

                <Button onClick={updateContent} className="w-full bg-blue-600 hover:bg-blue-700 h-12 text-lg">
                  💾 Salvar Conteúdo
                </Button>
              </div>
            </Card>
          </TabsContent>

          {/* 4️⃣ ZONAS DE ENTREGA */}
          <TabsContent value="entregas">
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-slate-800">Zonas de Entrega</h2>
                <Button onClick={() => setShowDeliveryModal(true)} className="bg-green-600 hover:bg-green-700">
                  ➕ Nova Zona de Entrega
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {deliveryZones.map((zone) => (
                  <Card key={zone.id} className="p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-lg font-bold text-slate-800">{zone.zone_name}</h3>
                        <p className="text-2xl font-bold text-blue-600 mt-2">{zone.delivery_price} Kzs</p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        zone.active ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-700"
                      }`}>
                        {zone.active ? "Activo" : "Inactivo"}
                      </span>
                    </div>
                    <Button
                      onClick={() => deleteDeliveryZone(zone.id)}
                      size="sm"
                      variant="outline"
                      className="w-full text-red-600"
                    >
                      🗑️ Eliminar Zona
                    </Button>
                  </Card>
                ))}
                
                {deliveryZones.length === 0 && (
                  <Card className="p-12 text-center col-span-3">
                    <p className="text-slate-500">Nenhuma zona de entrega criada ainda</p>
                  </Card>
                )}
              </div>
            </div>
          </TabsContent>

          {/* 5️⃣ UTILIZADORES */}
          <TabsContent value="utilizadores">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="p-6">
                <h3 className="text-xl font-bold text-slate-800 mb-4">👤 Compradores ({buyers.length})</h3>
                <div className="space-y-3 max-h-[600px] overflow-y-auto">
                  {buyers.map((buyer) => (
                    <div key={buyer.id} className="p-4 border border-slate-200 rounded-lg">
                      <h4 className="font-semibold text-slate-800">{buyer.name}</h4>
                      <p className="text-sm text-slate-600">📞 {buyer.phone}</p>
                      <p className="text-xs text-slate-500 mt-1">
                        Registado: {new Date(buyer.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="p-6">
                <h3 className="text-xl font-bold text-slate-800 mb-4">🏪 Proprietários de Lojas ({storeOwners.length})</h3>
                <div className="space-y-3 max-h-[600px] overflow-y-auto">
                  {storeOwners.map((owner) => (
                    <div key={owner.id} className="p-4 border border-slate-200 rounded-lg">
                      <h4 className="font-semibold text-slate-800">{owner.name}</h4>
                      <p className="text-sm text-slate-600">📞 {owner.phone}</p>
                      <p className="text-xs text-slate-500 mt-1">
                        Registado: {new Date(owner.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </TabsContent>

          {/* 6️⃣ PEÇAS */}
          <TabsContent value="pecas">
            <Card className="p-6">
              <h2 className="text-2xl font-bold text-slate-800 mb-6">Gestão de Peças ({parts.length})</h2>
              
              <div className="space-y-4">
                {parts.filter(p => p.status === "pending").length > 0 && (
                  <div className="mb-8">
                    <h3 className="text-lg font-bold text-amber-700 mb-4">⏳ Pendentes de Aprovação</h3>
                    {parts.filter(p => p.status === "pending").map((part) => (
                      <div key={part.id} className="flex items-start gap-4 p-4 border border-amber-200 bg-amber-50 rounded-lg mb-3">
                        <img src={part.images[0]} alt={part.title} className="w-24 h-24 object-cover rounded" />
                        <div className="flex-1">
                          <h4 className="font-semibold text-slate-800">{part.title}</h4>
                          <p className="text-sm text-slate-600 mt-1">{part.description}</p>
                          <div className="flex gap-4 text-sm mt-2">
                            <span>🚗 {part.car_brand} {part.car_model}</span>
                            <span>💰 {part.price} AOA</span>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            onClick={() => handlePartApproval(part.id, "approved")}
                            size="sm"
                            className="bg-green-600 hover:bg-green-700"
                          >
                            Aprovar
                          </Button>
                          <Button
                            onClick={() => handlePartApproval(part.id, "rejected")}
                            size="sm"
                            variant="outline"
                            className="text-red-600"
                          >
                            Rejeitar
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <h3 className="text-lg font-bold text-slate-700 mb-4">Todas as Peças</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {parts.map((part) => (
                    <Card key={part.id} className="p-4">
                      <img src={part.images[0]} alt={part.title} className="w-full h-32 object-cover rounded mb-3" />
                      <h4 className="font-semibold text-sm">{part.title}</h4>
                      <p className="text-xs text-slate-600">{part.car_brand} {part.car_model}</p>
                      <div className="flex justify-between items-center mt-2">
                        <span className={`px-2 py-1 rounded text-xs font-semibold ${
                          part.status === "approved" ? "bg-green-100 text-green-700" :
                          part.status === "rejected" ? "bg-red-100 text-red-700" :
                          "bg-yellow-100 text-yellow-700"
                        }`}>
                          {part.status}
                        </span>
                        <span className="font-bold text-blue-600">{part.price} AOA</span>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            </Card>
          </TabsContent>

          {/* 7️⃣ TRANSAÇÕES */}
          <TabsContent value="transacoes">
            <Card className="p-6">
              <h2 className="text-2xl font-bold text-slate-800 mb-6">Transações ({transactions.length})</h2>
              
              {stats && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  <Card className="p-4 bg-green-50">
                    <p className="text-sm text-slate-600">Total em Espera</p>
                    <p className="text-2xl font-bold text-green-700">{stats.held_amount || 0} Kzs</p>
                  </Card>
                  <Card className="p-4 bg-blue-50">
                    <p className="text-sm text-slate-600">Total Liberado</p>
                    <p className="text-2xl font-bold text-blue-700">
                      {transactions.filter(t => t.status === "released").reduce((sum, t) => sum + t.amount, 0)} Kzs
                    </p>
                  </Card>
                  <Card className="p-4 bg-purple-50">
                    <p className="text-sm text-slate-600">Total de Transações</p>
                    <p className="text-2xl font-bold text-purple-700">{transactions.length}</p>
                  </Card>
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-3 px-4">Proprietário</th>
                      <th className="text-left py-3 px-4">Pedido ID</th>
                      <th className="text-left py-3 px-4">Valor</th>
                      <th className="text-left py-3 px-4">Status</th>
                      <th className="text-left py-3 px-4">Data</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((txn) => (
                      <tr key={txn.id} className="border-b hover:bg-slate-50">
                        <td className="py-3 px-4">{txn.store_owner_name}</td>
                        <td className="py-3 px-4 text-slate-600 text-sm">{txn.order_id.slice(0, 8)}...</td>
                        <td className="py-3 px-4 font-semibold">{txn.amount} Kzs</td>
                        <td className="py-3 px-4">
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            txn.status === "released" ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"
                          }`}>
                            {txn.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-600 text-sm">
                          {new Date(txn.created_at).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {/* Ad Zone Modal */}
      <Dialog open={showAdZoneModal} onOpenChange={setShowAdZoneModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Nova Zona de Anúncio</DialogTitle>
          </DialogHeader>
          <form onSubmit={createAdZone} className="space-y-4">
            <div>
              <Label>Nome da Zona</Label>
              <Input
                value={adZoneForm.zone_name}
                onChange={(e) => setAdZoneForm({ ...adZoneForm, zone_name: e.target.value })}
                placeholder="Ex: Zona 1 - Banner Principal"
                required
              />
            </div>
            <div>
              <Label>Posição</Label>
              <select
                value={adZoneForm.zone_position}
                onChange={(e) => setAdZoneForm({ ...adZoneForm, zone_position: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-md"
                required
              >
                <option value="">Selecione...</option>
                <option value="homepage_top">Topo da Página Inicial</option>
                <option value="homepage_middle">Meio da Página Inicial</option>
                <option value="sidebar_1">Barra Lateral 1</option>
                <option value="sidebar_2">Barra Lateral 2</option>
                <option value="between_products">Entre Produtos</option>
                <option value="footer">Rodapé</option>
                <option value="category_page">Página de Categoria</option>
              </select>
            </div>
            <div>
              <Label>Preço por Semana (Kzs)</Label>
              <Input
                type="number"
                value={adZoneForm.price_per_week}
                onChange={(e) => setAdZoneForm({ ...adZoneForm, price_per_week: parseFloat(e.target.value) })}
                min="7000"
                max="8000"
                required
              />
            </div>
            <Button type="submit" className="w-full bg-green-600 hover:bg-green-700">
              Criar Zona
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delivery Zone Modal */}
      <Dialog open={showDeliveryModal} onOpenChange={setShowDeliveryModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Nova Zona de Entrega</DialogTitle>
          </DialogHeader>
          <form onSubmit={createDeliveryZone} className="space-y-4">
            <div>
              <Label>Nome da Zona</Label>
              <Input
                value={deliveryForm.zone_name}
                onChange={(e) => setDeliveryForm({ ...deliveryForm, zone_name: e.target.value })}
                placeholder="Ex: Luanda Centro"
                required
              />
            </div>
            <div>
              <Label>Preço de Entrega (Kzs)</Label>
              <Input
                type="number"
                value={deliveryForm.delivery_price}
                onChange={(e) => setDeliveryForm({ ...deliveryForm, delivery_price: parseFloat(e.target.value) })}
                min="0"
                required
              />
            </div>
            <Button type="submit" className="w-full bg-green-600 hover:bg-green-700">
              Criar Zona
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Ad Upload Modal with Live Preview */}
      <Dialog open={showAdUploadModal} onOpenChange={setShowAdUploadModal}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl">
              📤 Carregar Anúncio - {selectedZone?.zone_name}
            </DialogTitle>
          </DialogHeader>

          {selectedZone && (
            <form onSubmit={uploadAdToZone} className="space-y-6">
              {/* Zone Specs */}
              <div className="p-4 bg-blue-50 rounded-lg border-2 border-blue-200">
                <h3 className="font-bold text-blue-900 mb-3">📐 Especificações Obrigatórias</h3>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="p-2 bg-white rounded">
                    <span className="text-slate-600">Dimensões:</span>
                    <p className="font-bold text-lg">{selectedZone.width}x{selectedZone.height}px</p>
                  </div>
                  <div className="p-2 bg-white rounded">
                    <span className="text-slate-600">Tamanho Máximo:</span>
                    <p className="font-bold text-lg text-red-600">{selectedZone.max_file_size_kb}KB</p>
                  </div>
                  <div className="p-2 bg-white rounded">
                    <span className="text-slate-600">Formatos:</span>
                    <p className="font-bold text-lg">{selectedZone.allowed_formats.join(', ')}</p>
                  </div>
                  <div className="p-2 bg-white rounded">
                    <span className="text-slate-600">Posição:</span>
                    <p className="font-bold text-sm">{selectedZone.description}</p>
                  </div>
                </div>
              </div>

              {/* Advertiser Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="font-semibold">Nome do Anunciante *</Label>
                  <Input
                    value={adUploadForm.advertiser_name}
                    onChange={(e) => setAdUploadForm({ ...adUploadForm, advertiser_name: e.target.value })}
                    placeholder="Nome da empresa"
                    required
                  />
                </div>
                <div>
                  <Label className="font-semibold">Contacto *</Label>
                  <Input
                    value={adUploadForm.advertiser_contact}
                    onChange={(e) => setAdUploadForm({ ...adUploadForm, advertiser_contact: e.target.value })}
                    placeholder="Email ou telefone"
                    required
                  />
                </div>
              </div>

              <div>
                <Label className="font-semibold">URL de Destino (opcional)</Label>
                <Input
                  value={adUploadForm.ad_url}
                  onChange={(e) => setAdUploadForm({ ...adUploadForm, ad_url: e.target.value })}
                  placeholder="https://exemplo.com"
                  type="url"
                />
              </div>

              {/* File Upload */}
              <div>
                <Label className="font-semibold">Imagem do Anúncio *</Label>
                <input
                  type="file"
                  accept="image/jpeg,image/jpg,image/png"
                  onChange={handleAdFileSelect}
                  className="mt-2 block w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  required={!adUploadForm.preview}
                />
              </div>

              {/* Live Preview */}
              {adUploadForm.preview && (
                <div className="p-4 bg-slate-50 rounded-lg border-2 border-slate-300">
                  <h3 className="font-bold text-slate-800 mb-3">👁️ Pré-visualização</h3>
                  <div className="flex justify-center">
                    <img
                      src={adUploadForm.preview}
                      alt="Preview"
                      style={{
                        width: `${selectedZone.width}px`,
                        height: `${selectedZone.height}px`,
                        objectFit: 'contain'
                      }}
                      className="border-2 border-dashed border-blue-400 rounded shadow-lg"
                    />
                  </div>
                  <p className="text-center text-sm text-slate-600 mt-2">
                    Assim o anúncio será exibido no site ({selectedZone.width}x{selectedZone.height}px)
                  </p>
                </div>
              )}

              <div className="flex gap-3">
                <Button
                  type="button"
                  onClick={() => setShowAdUploadModal(false)}
                  variant="outline"
                  className="flex-1"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  className="flex-1 bg-green-600 hover:bg-green-700"
                  disabled={!adUploadForm.file && !adUploadForm.preview}
                >
                  💾 Salvar Anúncio
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Campaign Approval/Rejection Modal */}
      <Dialog open={showApprovalModal} onOpenChange={setShowApprovalModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-2xl">Revisão de Campanha Publicitária</DialogTitle>
          </DialogHeader>

          {selectedCampaign && (
            <div className="space-y-6">
              {/* Campaign Details */}
              <div className="p-4 bg-slate-50 rounded-lg">
                <h3 className="font-bold text-slate-800 mb-3">Detalhes da Campanha</h3>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="text-slate-600">Zona:</span>
                    <p className="font-semibold">{adZones.find(z => z.id === selectedCampaign.zone_id)?.zone_name}</p>
                  </div>
                  <div>
                    <span className="text-slate-600">Duração:</span>
                    <p className="font-semibold">{selectedCampaign.duration_days} dias</p>
                  </div>
                  <div>
                    <span className="text-slate-600">Valor:</span>
                    <p className="font-semibold text-green-600">{selectedCampaign.amount_paid} Kzs</p>
                  </div>
                  <div>
                    <span className="text-slate-600">Referência:</span>
                    <p className="font-semibold text-xs">{selectedCampaign.payment_reference}</p>
                  </div>
                </div>
              </div>

              {/* Ad Preview */}
              {selectedCampaign.ad_image && (
                <div className="p-4 bg-white rounded-lg border-2 border-slate-200">
                  <h3 className="font-bold text-slate-800 mb-3">👁️ Pré-visualização do Anúncio</h3>
                  <div className="flex justify-center">
                    <img
                      src={selectedCampaign.ad_image}
                      alt="Campaign Preview"
                      className="max-w-full rounded shadow-lg border-2 border-blue-300"
                    />
                  </div>
                  {selectedCampaign.ad_url && (
                    <p className="text-sm text-slate-600 mt-3 text-center">
                      <strong>URL:</strong> <a href={selectedCampaign.ad_url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">{selectedCampaign.ad_url}</a>
                    </p>
                  )}
                </div>
              )}

              {/* Rejection Reason */}
              <div>
                <Label className="text-base font-semibold">Razão da Rejeição (opcional se aprovar)</Label>
                <textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Ex: Imagem não cumpre as especificações, conteúdo inapropriado, etc."
                  className="mt-2 w-full px-4 py-3 border-2 border-slate-300 rounded-lg min-h-[100px] focus:border-blue-500 focus:outline-none"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                <Button
                  onClick={() => setShowApprovalModal(false)}
                  variant="outline"
                  className="flex-1 h-12"
                >
                  Cancelar
                </Button>
                <Button
                  onClick={rejectCampaign}
                  variant="outline"
                  className="flex-1 h-12 text-red-600 border-red-600 hover:bg-red-50"
                >
                  ✗ Rejeitar Campanha
                </Button>
                <Button
                  onClick={approveCampaign}
                  className="flex-1 h-12 bg-green-600 hover:bg-green-700"
                >
                  ✓ Aprovar Campanha
                </Button>
              </div>

              <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                <p className="text-sm text-blue-800">
                  <strong>Nota:</strong> Ao aprovar, o anúncio ficará imediatamente visível no site por {selectedCampaign.duration_days} dias. O anunciante receberá uma notificação por email.
                </p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default NewAdminDashboard;
