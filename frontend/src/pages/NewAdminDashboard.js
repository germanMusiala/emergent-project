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
  const [showAdZoneModal, setShowAdZoneModal] = useState(false);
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

          {/* REST OF THE TABS WILL BE IN THE NEXT PART */}
        </Tabs>
      </main>
    </div>
  );
};

export default NewAdminDashboard;
