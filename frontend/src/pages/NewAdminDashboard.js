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
import RichTextEditor from "@/components/RichTextEditor";
import DeliveryZoneMap from "@/components/DeliveryZoneMap";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  flexRender,
} from "@tanstack/react-table";

const NewAdminDashboard = ({ user, token, onLogout }) => {
  const [activeTab, setActiveTab] = useState("anuncios");
  const [loading, setLoading] = useState(false);
  const [darkMode, setDarkMode] = useState(localStorage.getItem("admin_dark_mode") === "true");
  
  // Bulk Actions State
  const [selectedCampaigns, setSelectedCampaigns] = useState([]);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkAction, setBulkAction] = useState("");
  
  // Price Editing State
  const [showPriceModal, setShowPriceModal] = useState(false);
  const [editingZone, setEditingZone] = useState(null);
  const [newPrice, setNewPrice] = useState(0);
  
  // Ad Zones State
  const [adZones, setAdZones] = useState([]);
  const [pendingCampaigns, setPendingCampaigns] = useState([]);
  const [allCampaigns, setAllCampaigns] = useState([]);
  const [campaignFilter, setCampaignFilter] = useState("pending"); // pending, approved, rejected, all
  const [showAdZoneModal, setShowAdZoneModal] = useState(false);
  const [showAdUploadModal, setShowAdUploadModal] = useState(false);
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [showImageGallery, setShowImageGallery] = useState(false);
  const [galleryImages, setGalleryImages] = useState([]);
  const [galleryIndex, setGalleryIndex] = useState(0);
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
    delivery_price: 0,
    price_per_km: 0,
    coordinates: []
  });
  const [drawnCoordinates, setDrawnCoordinates] = useState(null);
  
  // Image Approval State
  const [pendingImages, setPendingImages] = useState([]);
  const [showImageApprovalModal, setShowImageApprovalModal] = useState(false);
  const [selectedApproval, setSelectedApproval] = useState(null);
  const [imageRejectionReason, setImageRejectionReason] = useState("");
  
  // Category Images State
  const [categoryImages, setCategoryImages] = useState([]);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [categoryForm, setCategoryForm] = useState({
    category_id: "",
    category_name: "",
    icon: "📦",
    description: "",
    order: 0
  });
  const [categoryImageFile, setCategoryImageFile] = useState(null);
  
  // Production Stats
  const [productionStats, setProductionStats] = useState(null);
  
  // Dealers State  
  const [pendingDealers, setPendingDealers] = useState([]);
  
  // Province Settings State
  const [provinces, setProvinces] = useState([]);
  const [provinceSettings, setProvinceSettings] = useState({
    autoRotate: true,
    rotationInterval: 6000,
    showStats: true,
    showQuote: true
  });
  const [editingProvince, setEditingProvince] = useState(null);
  const [showProvinceModal, setShowProvinceModal] = useState(false);
  const [provinceForm, setProvinceForm] = useState({});
  const [provinceImageFile, setProvinceImageFile] = useState(null);
  const [provinceImagePreview, setProvinceImagePreview] = useState(null);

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
        fetchAllCampaigns(),
        fetchTheme(),
        fetchContent(),
        fetchDeliveryZones(),
        fetchPendingImages(),
        fetchCategoryImages(),
        fetchProductionStats(),
        fetchPendingDealers(),
        fetchProvinceSettings()
      ]);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch pending image approvals
  const fetchPendingImages = async () => {
    try {
      const res = await axios.get(`${API}/api/admin/pending-images`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPendingImages(res.data);
    } catch (error) {
      console.error("Error fetching pending images:", error);
    }
  };

  // Fetch category images
  const fetchCategoryImages = async () => {
    try {
      const res = await axios.get(`${API}/api/admin/category-images`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCategoryImages(res.data);
    } catch (error) {
      console.error("Error fetching category images:", error);
    }
  };

  // Fetch production stats
  const fetchProductionStats = async () => {
    try {
      const res = await axios.get(`${API}/api/admin/production-stats`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setProductionStats(res.data);
    } catch (error) {
  // Fetch province settings
  const fetchProvinceSettings = async () => {
    try {
      const res = await axios.get(`${API}/api/admin/province-settings`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setProvinces(res.data.provinces);
      setProvinceSettings(res.data.settings);
    } catch (error) {
      console.error("Error fetching province settings:", error);
    }
  };

      console.error("Error fetching production stats:", error);
    }
  };

  // Fetch pending dealers
  const fetchPendingDealers = async () => {
    try {
      const res = await axios.get(`${API}/api/admin/dealers/pending`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPendingDealers(res.data);
    } catch (error) {
      console.error("Error fetching pending dealers:", error);
    }
  };

  // Approve images
  const approveImages = async (approvalId) => {
    try {
      await axios.post(`${API}/api/admin/approve-images/${approvalId}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Imagens aprovadas com sucesso!");
      fetchPendingImages();
      fetchProductionStats();
      setShowImageApprovalModal(false);
    } catch (error) {
      toast.error("Erro ao aprovar imagens");
    }
  };

  // Reject images
  const rejectImages = async (approvalId) => {
    if (!imageRejectionReason.trim()) {
      toast.error("Por favor, forneça um motivo para a rejeição");
      return;
    }
    try {
      const formData = new FormData();
      formData.append("rejection_reason", imageRejectionReason);
      
      await axios.post(`${API}/api/admin/reject-images/${approvalId}`, formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Imagens rejeitadas");
      fetchPendingImages();
      setShowImageApprovalModal(false);
      setImageRejectionReason("");
    } catch (error) {
      toast.error("Erro ao rejeitar imagens");
    }
  };

  // Save category image
  const saveCategoryImage = async () => {
    try {
      const formData = new FormData();
      formData.append("category_id", categoryForm.category_id);
      formData.append("category_name", categoryForm.category_name);
      formData.append("icon", categoryForm.icon);
      formData.append("description", categoryForm.description);
      formData.append("order", categoryForm.order.toString());
      
      if (categoryImageFile) {
        formData.append("image", categoryImageFile);
      }
      
      if (editingCategory) {
        await axios.put(`${API}/api/admin/category-images/${categoryForm.category_id}`, formData, {
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "multipart/form-data" }
        });
      } else {
        if (!categoryImageFile) {
          toast.error("Por favor, selecione uma imagem");
          return;
        }
        await axios.post(`${API}/api/admin/category-images`, formData, {
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "multipart/form-data" }
        });
      }
      
      toast.success("Categoria salva com sucesso!");
      fetchCategoryImages();
      setShowCategoryModal(false);
      setCategoryForm({ category_id: "", category_name: "", icon: "📦", description: "", order: 0 });
      setCategoryImageFile(null);
      setEditingCategory(null);
    } catch (error) {
      toast.error("Erro ao salvar categoria");
    }
  };

  // Initialize production data
  const initProductionData = async () => {
    try {
      const res = await axios.post(`${API}/api/admin/init-production-data`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success(res.data.message);
      fetchAllData();
    } catch (error) {
      toast.error("Erro ao inicializar dados");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("admin_token");
    localStorage.removeItem("admin_user");
    localStorage.removeItem("admin_session_expiry");
    onLogout();
  };
  
  const toggleDarkMode = () => {
    const newMode = !darkMode;
    setDarkMode(newMode);
    localStorage.setItem("admin_dark_mode", newMode.toString());
    if (newMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  };
  
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, []);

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

  const fetchAllCampaigns = async () => {
    try {
      const response = await axios.get(`${API}/admin/campaigns/all`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAllCampaigns(response.data);
    } catch (error) {
      console.error("Error fetching all campaigns:", error);
    }
  };

  const getFilteredCampaigns = () => {
    if (campaignFilter === "pending") return pendingCampaigns;
    if (campaignFilter === "all") return allCampaigns;
    return allCampaigns.filter(c => c.status === campaignFilter);
  };

  const openImageGallery = (campaign) => {
    const images = [];
    if (campaign.ad_image) images.push(campaign.ad_image);
    if (campaign.ad_images && campaign.ad_images.length > 0) {
      images.push(...campaign.ad_images.filter(img => img !== campaign.ad_image));
    }
    if (images.length > 0) {
      setGalleryImages(images);
      setGalleryIndex(0);
      setShowImageGallery(true);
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
      const zoneData = {
        ...deliveryForm,
        coordinates: drawnCoordinates || deliveryForm.coordinates
      };
      
      await axios.post(`${API}/admin/delivery-zones`, zoneData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Zona de entrega adicionada!");
      setShowDeliveryModal(false);
      setDeliveryForm({ zone_name: "", delivery_price: 0, price_per_km: 0, coordinates: [] });
      setDrawnCoordinates(null);
      fetchDeliveryZones();
    } catch (error) {
      toast.error("Erro ao adicionar zona");
    }
  };
  
  // Bulk Actions
  const handleBulkAction = async () => {
    if (selectedCampaigns.length === 0) {
      toast.error("Selecione pelo menos uma campanha");
      return;
    }
    
    try {
      const response = await axios.post(
        `${API}/admin/campaigns/bulk-action`,
        {
          campaign_ids: selectedCampaigns,
          action: bulkAction,
          rejection_reason: bulkAction === "reject" ? rejectionReason : ""
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      toast.success(response.data.message);
      setSelectedCampaigns([]);
      setShowBulkModal(false);
      fetchPendingCampaigns();
      fetchAdZones();
    } catch (error) {
      toast.error("Erro ao processar ação em lote");
    }
  };
  
  const toggleCampaignSelection = (campaignId) => {
    setSelectedCampaigns(prev => 
      prev.includes(campaignId) 
        ? prev.filter(id => id !== campaignId)
        : [...prev, campaignId]
    );
  };
  
  const selectAllCampaigns = () => {
    if (selectedCampaigns.length === pendingCampaigns.length) {
      setSelectedCampaigns([]);
    } else {
      setSelectedCampaigns(pendingCampaigns.map(c => c.id));
    }
  };
  
  // Price Editing
  const openPriceModal = (zone) => {
    setEditingZone(zone);
    setNewPrice(zone.price_per_week);
    setShowPriceModal(true);
  };
  
  const handlePriceUpdate = async () => {
    try {
  // ============================================================================
  // PROVINCE FUNCTIONS
  // ============================================================================

  const handleProvinceEdit = (province) => {
    setEditingProvince(province);
    setProvinceForm({
      ...province,
      image: province.image || ""
    });
    setProvinceImagePreview(province.image);
    setProvinceImageFile(null);
    setShowProvinceModal(true);
  };

  const handleProvinceImageSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) { // 2MB limit
      toast.error("Imagem muito grande! Máximo 2MB");
      return;
    }

    setProvinceImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setProvinceImagePreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const saveProvince = async () => {
    try {
      const formData = new FormData();
      Object.keys(provinceForm).forEach(key => {
        if (key !== 'image' && provinceForm[key] !== null) {
          formData.append(key, provinceForm[key]);
        }
      });

      if (provinceImageFile) {
        formData.append("image", provinceImageFile);
      }

      await axios.put(`${API}/api/admin/province/${editingProvince.id}`, formData, {
        headers: { 
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data"
        }
      });

      toast.success("Província atualizada com sucesso!");
      setShowProvinceModal(false);
      fetchProvinceSettings();
    } catch (error) {
      toast.error("Erro ao atualizar província");
      console.error(error);
    }
  };

  const toggleProvinceVisibility = async (provinceId) => {
    try {
      await axios.delete(`${API}/api/admin/province/${provinceId}/toggle`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Visibilidade alterada!");
      fetchProvinceSettings();
    } catch (error) {
      toast.error("Erro ao alterar visibilidade");
    }
  };

  const updateProvinceGeneralSettings = async () => {
    try {
      const formData = new FormData();
      formData.append("autoRotate", provinceSettings.autoRotate);
      formData.append("rotationInterval", provinceSettings.rotationInterval);
      formData.append("showStats", provinceSettings.showStats);
      formData.append("showQuote", provinceSettings.showQuote);

      await axios.put(`${API}/api/admin/province-settings/general`, formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Configurações gerais atualizadas!");
    } catch (error) {
      toast.error("Erro ao atualizar configurações");
    }
  };

      await axios.patch(
        `${API}/admin/ad-zones/${editingZone.id}/price?price_per_week=${newPrice}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success("Preço atualizado!");
      setShowPriceModal(false);
      fetchAdZones();
    } catch (error) {
      toast.error("Erro ao atualizar preço");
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
  
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${darkMode ? 'dark bg-slate-900' : 'bg-gradient-to-br from-slate-50 to-slate-100'}`}>
      {/* Header */}
      <header className={`${darkMode ? 'bg-slate-800' : 'bg-white'} shadow-md border-b sticky top-0 z-50`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 ${darkMode ? 'bg-slate-700' : 'bg-blue-600'} rounded-full flex items-center justify-center`}>
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <div>
              <div className="bankada-logo-container">
                <img 
                  src="https://customer-assets.emergentagent.com/job_motorspare-market/artifacts/4kzj2l9t_Bankada_logo.jpg" 
                  alt="BANKADA" 
                  className="bankada-logo-image-compact"
                />
                <p className={`bankada-tagline-compact ${darkMode ? 'text-slate-200' : ''}`}>Mercado Digital de Peças Auto</p>
              </div>
              <h1 className={`text-lg font-bold ${darkMode ? 'text-white' : 'text-slate-800'}`}>🛡️ Painel de Administração</h1>
              <p className={`text-xs ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>Olá, {user?.email}</p>
            </div>
          </div>
          <div className="flex gap-3 items-center">
            {/* Dark Mode Toggle */}
            <Button
              onClick={toggleDarkMode}
              variant="outline"
              className={`${darkMode ? 'bg-slate-700 text-white border-slate-600 hover:bg-slate-600' : 'bg-white text-blue-600 hover:bg-blue-50'}`}
            >
              {darkMode ? '☀️ Modo Claro' : '🌙 Modo Escuro'}
            </Button>
            <Button 
              onClick={handleLogout} 
              variant="outline" 
              className={`${darkMode ? 'text-red-400 hover:text-red-300 border-red-400' : 'text-red-600 hover:text-red-700'}`}
            >
              🚪 Sair
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-6 mb-8">
            <TabsTrigger value="dashboard">📊 Dashboard</TabsTrigger>
            <TabsTrigger value="anuncios">📢 Anúncios</TabsTrigger>
            <TabsTrigger value="imagens">🖼️ Imagens</TabsTrigger>
            <TabsTrigger value="categorias">📁 Categorias</TabsTrigger>
            <TabsTrigger value="provincias">🇦🇴 Províncias</TabsTrigger>
            <TabsTrigger value="tema">🎨 Tema</TabsTrigger>
            <TabsTrigger value="entregas">🚚 Entregas</TabsTrigger>
          </TabsList>

          {/* 📊 PRODUCTION DASHBOARD */}
          <TabsContent value="dashboard">
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-slate-800'}`}>
                  Painel de Produção
                </h2>
                <Button onClick={initProductionData} variant="outline">
                  🔧 Inicializar Dados
                </Button>
              </div>

              {productionStats && (
                <>
                  {/* Quick Stats Grid */}
                  <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                    <Card className={`p-4 ${darkMode ? 'bg-slate-800' : 'bg-white'}`}>
                      <p className="text-sm text-slate-500">Total Usuários</p>
                      <p className="text-3xl font-bold text-blue-600">{productionStats.users?.total || 0}</p>
                      <p className="text-xs text-slate-400">{productionStats.users?.buyers || 0} compradores</p>
                    </Card>
                    <Card className={`p-4 ${darkMode ? 'bg-slate-800' : 'bg-white'}`}>
                      <p className="text-sm text-slate-500">Lojas</p>
                      <p className="text-3xl font-bold text-green-600">{productionStats.users?.store_owners || 0}</p>
                      <p className="text-xs text-slate-400">lojistas ativos</p>
                    </Card>
                    <Card className={`p-4 ${darkMode ? 'bg-slate-800' : 'bg-white'}`}>
                      <p className="text-sm text-slate-500">Peças</p>
                      <p className="text-3xl font-bold text-purple-600">{productionStats.parts?.total || 0}</p>
                      <p className="text-xs text-slate-400">{productionStats.parts?.active || 0} ativas</p>
                    </Card>
                    <Card className={`p-4 ${darkMode ? 'bg-slate-800' : 'bg-white'}`}>
                      <p className="text-sm text-slate-500">Pedidos</p>
                      <p className="text-3xl font-bold text-amber-600">{productionStats.orders?.total || 0}</p>
                      <p className="text-xs text-slate-400">{productionStats.orders?.pending || 0} pendentes</p>
                    </Card>
                    <Card className={`p-4 ${darkMode ? 'bg-slate-800' : 'bg-white'}`}>
                      <p className="text-sm text-slate-500">Campanhas</p>
                      <p className="text-3xl font-bold text-red-600">{productionStats.ads?.active_campaigns || 0}</p>
                      <p className="text-xs text-slate-400">{productionStats.ads?.pending_approval || 0} pendentes</p>
                    </Card>
                    <Card className={`p-4 ${darkMode ? 'bg-slate-800' : 'bg-white'}`}>
                      <p className="text-sm text-slate-500">Carros</p>
                      <p className="text-3xl font-bold text-cyan-600">{productionStats.cars?.total || 0}</p>
                      <p className="text-xs text-slate-400">{productionStats.dealers?.verified || 0} dealers</p>
                    </Card>
                  </div>

                  {/* Pending Actions */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <Card className={`p-6 ${darkMode ? 'bg-slate-800' : 'bg-white'} border-l-4 border-l-amber-500`}>
                      <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                        🖼️ Imagens Pendentes
                        {productionStats.image_approvals?.pending > 0 && (
                          <span className="px-2 py-0.5 bg-amber-500 text-white rounded-full text-xs">
                            {productionStats.image_approvals.pending}
                          </span>
                        )}
                      </h3>
                      <p className="text-4xl font-bold text-amber-600">{productionStats.image_approvals?.pending || 0}</p>
                      <p className="text-sm text-slate-500 mt-2">
                        {productionStats.image_approvals?.approved || 0} aprovadas • {productionStats.image_approvals?.rejected || 0} rejeitadas
                      </p>
                      <Button 
                        onClick={() => setActiveTab("imagens")} 
                        className="mt-4 w-full"
                        variant={productionStats.image_approvals?.pending > 0 ? "default" : "outline"}
                      >
                        Ver Pendentes →
                      </Button>
                    </Card>

                    <Card className={`p-6 ${darkMode ? 'bg-slate-800' : 'bg-white'} border-l-4 border-l-blue-500`}>
                      <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                        📢 Anúncios Pendentes
                        {productionStats.ads?.pending_approval > 0 && (
                          <span className="px-2 py-0.5 bg-blue-500 text-white rounded-full text-xs">
                            {productionStats.ads.pending_approval}
                          </span>
                        )}
                      </h3>
                      <p className="text-4xl font-bold text-blue-600">{productionStats.ads?.pending_approval || 0}</p>
                      <p className="text-sm text-slate-500 mt-2">
                        {productionStats.ads?.active_campaigns || 0} campanhas ativas
                      </p>
                      <Button 
                        onClick={() => setActiveTab("anuncios")} 
                        className="mt-4 w-full"
                        variant={productionStats.ads?.pending_approval > 0 ? "default" : "outline"}
                      >
                        Ver Anúncios →
                      </Button>
                    </Card>

                    <Card className={`p-6 ${darkMode ? 'bg-slate-800' : 'bg-white'} border-l-4 border-l-green-500`}>
                      <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                        🚗 Dealers Pendentes
                        {productionStats.dealers?.pending > 0 && (
                          <span className="px-2 py-0.5 bg-green-500 text-white rounded-full text-xs">
                            {productionStats.dealers.pending}
                          </span>
                        )}
                      </h3>
                      <p className="text-4xl font-bold text-green-600">{productionStats.dealers?.pending || 0}</p>
                      <p className="text-sm text-slate-500 mt-2">
                        {productionStats.dealers?.verified || 0} verificados
                      </p>
                      <Button className="mt-4 w-full" variant="outline">
                        Ver Dealers →
                      </Button>
                    </Card>
                  </div>

                  {/* Platform Status */}
                  <Card className={`p-6 ${darkMode ? 'bg-slate-800' : 'bg-white'}`}>
                    <h3 className="font-bold text-lg mb-4">🟢 Status da Plataforma</h3>
                    <div className="flex items-center gap-4">
                      <div className="w-4 h-4 rounded-full bg-green-500 animate-pulse"></div>
                      <span className="font-medium text-green-600">Operacional</span>
                      <span className="text-slate-500">•</span>
                      <span className="text-slate-500 text-sm">
                        Última verificação: {new Date(productionStats.platform_health?.last_checked).toLocaleString('pt-PT')}
                      </span>
                    </div>
                  </Card>
                </>
              )}
            </div>
          </TabsContent>

          {/* 🖼️ IMAGE APPROVAL WORKFLOW */}
          <TabsContent value="imagens">
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-slate-800'}`}>
                  Aprovação de Imagens
                </h2>
                <div className="flex items-center gap-2">
                  <span className="text-slate-500">{pendingImages.length} pendentes</span>
                  <Button onClick={fetchPendingImages} variant="outline" size="sm">
                    🔄 Atualizar
                  </Button>
                </div>
              </div>

              {pendingImages.length === 0 ? (
                <Card className={`p-12 text-center ${darkMode ? 'bg-slate-800' : 'bg-white'}`}>
                  <p className="text-5xl mb-4">✅</p>
                  <p className="text-lg font-medium">Nenhuma imagem pendente de aprovação</p>
                  <p className="text-slate-500">Todas as imagens foram revisadas</p>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {pendingImages.map((approval) => (
                    <Card key={approval.id} className={`overflow-hidden ${darkMode ? 'bg-slate-800' : 'bg-white'}`}>
                      {/* Image Preview Grid */}
                      <div className="aspect-video bg-slate-100 relative">
                        <div className="grid grid-cols-2 gap-1 p-1 h-full">
                          {approval.images?.slice(0, 4).map((img, idx) => (
                            <img 
                              key={idx}
                              src={img}
                              alt={`Preview ${idx + 1}`}
                              className="w-full h-full object-cover rounded"
                            />
                          ))}
                        </div>
                        {approval.images?.length > 4 && (
                          <div className="absolute bottom-2 right-2 px-2 py-1 bg-black/60 text-white text-xs rounded">
                            +{approval.images.length - 4} mais
                          </div>
                        )}
                      </div>
                      
                      <div className="p-4">
                        <div className="flex items-center justify-between mb-2">
                          <p className="font-bold">{approval.part_details?.title || "Peça"}</p>
                          <span className="px-2 py-0.5 bg-amber-100 text-amber-700 rounded text-xs">
                            Pendente
                          </span>
                        </div>
                        <p className="text-sm text-slate-500 mb-1">
                          {approval.part_details?.car_brand} {approval.part_details?.car_model}
                        </p>
                        <p className="text-sm text-slate-500">
                          Loja: {approval.store_owner_name}
                        </p>
                        <p className="text-xs text-slate-400 mt-2">
                          {new Date(approval.created_at).toLocaleString('pt-PT')}
                        </p>

                        <div className="flex gap-2 mt-4">
                          <Button
                            onClick={() => approveImages(approval.id)}
                            className="flex-1 bg-green-600 hover:bg-green-700"
                            size="sm"
                          >
                            ✓ Aprovar
                          </Button>
                          <Button
                            onClick={() => {
                              setSelectedApproval(approval);
                              setShowImageApprovalModal(true);
                            }}
                            variant="outline"
                            className="flex-1 border-red-300 text-red-600 hover:bg-red-50"
                            size="sm"
                          >
                            ✗ Rejeitar
                          </Button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          {/* 📁 CATEGORY IMAGE MANAGEMENT */}
          <TabsContent value="categorias">
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-slate-800'}`}>
                  Gestão de Categorias
                </h2>
                <Button 
                  onClick={() => {
                    setEditingCategory(null);
                    setCategoryForm({ category_id: "", category_name: "", icon: "📦", description: "", order: 0 });
                    setShowCategoryModal(true);
                  }}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  + Nova Categoria
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {categoryImages.map((cat) => (
                  <Card key={cat.id} className={`overflow-hidden ${darkMode ? 'bg-slate-800' : 'bg-white'}`}>
                    <div className="aspect-video bg-gradient-to-br from-slate-100 to-slate-200 relative">
                      {cat.image_url ? (
                        <img src={cat.image_url} alt={cat.category_name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-6xl">
                          {cat.icon}
                        </div>
                      )}
                      <div className="absolute top-2 right-2 flex gap-1">
                        <span className={`px-2 py-0.5 rounded text-xs ${cat.is_active ? 'bg-green-500 text-white' : 'bg-slate-500 text-white'}`}>
                          {cat.is_active ? 'Ativo' : 'Inativo'}
                        </span>
                        <span className="px-2 py-0.5 bg-blue-500 text-white rounded text-xs">
                          #{cat.order}
                        </span>
                      </div>
                    </div>
                    <div className="p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-2xl">{cat.icon}</span>
                        <h3 className="font-bold">{cat.category_name}</h3>
                      </div>
                      <p className="text-sm text-slate-500 mb-4">{cat.description || "Sem descrição"}</p>
                      
                      <div className="flex gap-2">
                        <Button
                          onClick={() => {
                            setEditingCategory(cat);
                            setCategoryForm({
                              category_id: cat.category_id,
                              category_name: cat.category_name,
                              icon: cat.icon,
                              description: cat.description || "",
                              order: cat.order
                            });
                            setShowCategoryModal(true);
                          }}
                          variant="outline"
                          size="sm"
                          className="flex-1"
                        >
                          ✏️ Editar
                        </Button>
                        <Button
                          onClick={async () => {
                            try {
                              await axios.delete(`${API}/api/admin/category-images/${cat.category_id}`, {
                                headers: { Authorization: `Bearer ${token}` }
                              });
                              toast.success("Categoria removida");
                              fetchCategoryImages();
                            } catch (error) {
                              toast.error("Erro ao remover categoria");
                            }
                          }}
                          variant="outline"
                          size="sm"
                          className="border-red-300 text-red-600 hover:bg-red-50"
                        >
                          🗑️
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          </TabsContent>

          {/* 1️⃣ GESTÃO DE ANÚNCIOS */}
          <TabsContent value="anuncios">
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-slate-800'}`}>Gestão de Anúncios</h2>
              </div>

              {/* Status Filter Tabs */}
              <div className="flex gap-2 mb-6 flex-wrap">
                <Button
                  onClick={() => setCampaignFilter("pending")}
                  variant={campaignFilter === "pending" ? "default" : "outline"}
                  size="sm"
                  className={campaignFilter === "pending" ? "bg-orange-600 hover:bg-orange-700" : ""}
                >
                  ⏳ Pendentes ({pendingCampaigns.length})
                </Button>
                <Button
                  onClick={() => { setCampaignFilter("aprovado"); fetchAllCampaigns(); }}
                  variant={campaignFilter === "aprovado" ? "default" : "outline"}
                  size="sm"
                  className={campaignFilter === "aprovado" ? "bg-green-600 hover:bg-green-700" : ""}
                >
                  ✓ Aprovados ({allCampaigns.filter(c => c.status === "aprovado").length})
                </Button>
                <Button
                  onClick={() => { setCampaignFilter("rejeitado"); fetchAllCampaigns(); }}
                  variant={campaignFilter === "rejeitado" ? "default" : "outline"}
                  size="sm"
                  className={campaignFilter === "rejeitado" ? "bg-red-600 hover:bg-red-700" : ""}
                >
                  ✗ Rejeitados ({allCampaigns.filter(c => c.status === "rejeitado").length})
                </Button>
                <Button
                  onClick={() => { setCampaignFilter("all"); fetchAllCampaigns(); }}
                  variant={campaignFilter === "all" ? "default" : "outline"}
                  size="sm"
                >
                  📋 Todos ({allCampaigns.length})
                </Button>
              </div>

              {/* Campaigns Section based on filter */}
              {getFilteredCampaigns().length > 0 ? (
                <div className="mb-8">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className={`text-xl font-bold ${darkMode ? 'text-orange-400' : 'text-orange-700'}`}>
                      {campaignFilter === "pending" && `⏳ Campanhas Pendentes de Aprovação (${pendingCampaigns.length})`}
                      {campaignFilter === "aprovado" && `✓ Campanhas Aprovadas (${allCampaigns.filter(c => c.status === "aprovado").length})`}
                      {campaignFilter === "rejeitado" && `✗ Campanhas Rejeitadas (${allCampaigns.filter(c => c.status === "rejeitado").length})`}
                      {campaignFilter === "all" && `📋 Todas as Campanhas (${allCampaigns.length})`}
                    </h3>
                    {campaignFilter === "pending" && selectedCampaigns.length > 0 && (
                      <div className="flex gap-2">
                        <Button
                          onClick={() => {
                            setBulkAction("approve");
                            setShowBulkModal(true);
                          }}
                          className="bg-green-600 hover:bg-green-700"
                          size="sm"
                        >
                          ✓ Aprovar Selecionadas ({selectedCampaigns.length})
                        </Button>
                        <Button
                          onClick={() => {
                            setBulkAction("reject");
                            setShowBulkModal(true);
                          }}
                          variant="outline"
                          className="text-red-600 border-red-600 hover:bg-red-50"
                          size="sm"
                        >
                          ✗ Rejeitar Selecionadas ({selectedCampaigns.length})
                        </Button>
                      </div>
                    )}
                  </div>
                  
                  {campaignFilter === "pending" && (
                    <div className="mb-4">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedCampaigns.length === pendingCampaigns.length && pendingCampaigns.length > 0}
                          onChange={selectAllCampaigns}
                          className="w-4 h-4"
                        />
                        <span className={darkMode ? 'text-slate-300' : 'text-slate-700'}>Selecionar Todas</span>
                      </label>
                    </div>
                  )}
                  
                  <div className="grid grid-cols-1 gap-4">
                    {getFilteredCampaigns().map((campaign) => {
                      const zone = adZones.find(z => z.id === campaign.zone_id);
                      const statusColors = {
                        pendente: darkMode ? 'border-orange-600 bg-orange-900/20' : 'border-orange-200 bg-orange-50',
                        aprovado: darkMode ? 'border-green-600 bg-green-900/20' : 'border-green-200 bg-green-50',
                        rejeitado: darkMode ? 'border-red-600 bg-red-900/20' : 'border-red-200 bg-red-50',
                      };
                      const cardClass = statusColors[campaign.status] || statusColors.pendente;
                      
                      return (
                        <Card key={campaign.id} className={`p-6 border-2 ${cardClass}`}>
                          <div className="flex gap-4">
                            {/* Checkbox - only for pending */}
                            {campaignFilter === "pending" && (
                              <div className="flex items-start">
                                <input
                                  type="checkbox"
                                  checked={selectedCampaigns.includes(campaign.id)}
                                  onChange={() => toggleCampaignSelection(campaign.id)}
                                  className="w-5 h-5 mt-2"
                                />
                              </div>
                            )}
                            {/* Ad Preview with Gallery Button */}
                            {campaign.ad_image && (
                              <div className="flex-shrink-0 relative group">
                                <img
                                  src={campaign.ad_image}
                                  alt="Preview"
                                  style={{
                                    width: zone ? `${Math.min(zone.width, 300)}px` : '300px',
                                    height: 'auto'
                                  }}
                                  className="rounded border-2 border-orange-300 shadow-lg cursor-pointer"
                                  onClick={() => openImageGallery(campaign)}
                                />
                                <button
                                  onClick={() => openImageGallery(campaign)}
                                  className="absolute bottom-2 right-2 bg-black/70 text-white px-2 py-1 rounded text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                  🔍 Ver Galeria {campaign.ad_images?.length > 0 ? `(${campaign.ad_images.length + 1})` : ''}
                                </button>
                              </div>
                            )}
                            
                            {/* Campaign Info */}
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <h4 className={`text-lg font-bold ${darkMode ? 'text-white' : 'text-slate-800'}`}>
                                  {zone?.zone_name || 'Zona Desconhecida'}
                                </h4>
                                <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                                  campaign.status === 'aprovado' ? 'bg-green-100 text-green-700' :
                                  campaign.status === 'rejeitado' ? 'bg-red-100 text-red-700' :
                                  'bg-orange-100 text-orange-700'
                                }`}>
                                  {campaign.status?.toUpperCase() || 'PENDENTE'}
                                </span>
                              </div>
                              
                              <div className={`space-y-1 text-sm ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                                <p><strong>Campanha ID:</strong> {campaign.id?.substring(0, 8)}...</p>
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
              ) : (
                <div className="text-center py-12">
                  <p className={`text-lg ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                    {campaignFilter === "pending" ? "Nenhuma campanha pendente de aprovação" :
                     campaignFilter === "aprovado" ? "Nenhuma campanha aprovada" :
                     campaignFilter === "rejeitado" ? "Nenhuma campanha rejeitada" :
                     "Nenhuma campanha encontrada"}
                  </p>
                </div>
              )}

              {/* Ad Zones Section */}
              <div>
                <h3 className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-slate-800'} mb-4`}>7 Zonas Fixas</h3>
                <div className="grid grid-cols-1 gap-4">
                {adZones.map((zone) => (
                  <Card key={zone.id} className={`p-6 ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white'}`}>
                    <div className="flex justify-between items-start gap-4">
                      <div className="flex-1">
                        <h3 className={`text-lg font-bold ${darkMode ? 'text-white' : 'text-slate-800'}`}>{zone.zone_name}</h3>
                        <p className={`text-sm ${darkMode ? 'text-slate-300' : 'text-slate-600'} mt-1`}>{zone.description}</p>
                        
                        {/* Specs */}
                        <div className="mt-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="font-semibold text-blue-900">📐 Especificações Técnicas</h4>
                            <span className="px-2 py-1 bg-purple-100 text-purple-700 text-xs font-semibold rounded-full">
                              ✨ Gerado por IA
                            </span>
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                            <div>
                              <span className={`${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>Dimensões:</span>
                              <p className={`font-bold ${darkMode ? 'text-white' : 'text-slate-800'}`}>{zone.width}x{zone.height}px</p>
                            </div>
                            <div>
                              <span className={`${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>Tamanho Máx:</span>
                              <p className={`font-bold ${darkMode ? 'text-white' : 'text-slate-800'}`}>{zone.max_file_size_kb}KB</p>
                            </div>
                            <div>
                              <span className={`${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>Formatos:</span>
                              <p className={`font-bold ${darkMode ? 'text-white' : 'text-slate-800'}`}>{zone.allowed_formats.join(', ')}</p>
                            </div>
                            <div>
                              <span className={`${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>Preço/Semana:</span>
                              <div className="flex items-center gap-2">
                                <p className="font-bold text-blue-600">{zone.price_per_week} Kzs</p>
                                <Button
                                  onClick={() => openPriceModal(zone)}
                                  size="sm"
                                  variant="outline"
                                  className="h-6 px-2 text-xs"
                                >
                                  ✏️ Editar
                                </Button>
                              </div>
                            </div>
                          </div>
                        </div>
                        
                        {zone.advertiser_name && (
                          <div className={`mt-4 p-3 ${darkMode ? 'bg-slate-700' : 'bg-slate-50'} rounded`}>
                            <p className={`text-sm ${darkMode ? 'text-slate-200' : 'text-slate-800'}`}><strong>Anunciante:</strong> {zone.advertiser_name}</p>
                            <p className={`text-sm ${darkMode ? 'text-slate-200' : 'text-slate-800'}`}><strong>Contacto:</strong> {zone.advertiser_contact}</p>
                            {zone.ad_image && (
                              <img 
                                src={zone.ad_image} 
                                alt="Anúncio" 
                                style={{ width: `${Math.min(zone.width, 300)}px`, height: 'auto' }}
                                className={`mt-2 rounded border-2 ${darkMode ? 'border-slate-600' : 'border-slate-300'}`}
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
                  <Card className={`p-12 text-center ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white'}`}>
                    <p className={`${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Nenhuma zona de anúncio encontrada</p>
                  </Card>
                )}
              </div>
            </div>
          </div>
        </TabsContent>

          {/* 🇦🇴 GESTÃO DE PROVÍNCIAS */}
          <TabsContent value="provincias">
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-slate-800'}`}>
                  Gestão do Banner de Províncias
                </h2>
                <div className="flex gap-2">
                  <Button onClick={() => fetchProvinceSettings()} variant="outline" size="sm">
                    🔄 Atualizar
                  </Button>
                </div>
              </div>

              {/* General Settings Card */}
              <Card className={`p-6 ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white'}`}>
                <h3 className={`text-lg font-bold mb-4 ${darkMode ? 'text-white' : 'text-slate-800'}`}>⚙️ Configurações Gerais</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="flex items-center justify-between p-3 border rounded-lg">
                    <Label className="cursor-pointer flex-1">Rotação Automática</Label>
                    <input 
                      type="checkbox" 
                      checked={provinceSettings.autoRotate}
                      onChange={(e) => setProvinceSettings({...provinceSettings, autoRotate: e.target.checked})}
                      className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                  </div>
                  <div className="flex items-center justify-between p-3 border rounded-lg">
                    <Label className="cursor-pointer flex-1">Mostrar Estatísticas</Label>
                    <input 
                      type="checkbox" 
                      checked={provinceSettings.showStats}
                      onChange={(e) => setProvinceSettings({...provinceSettings, showStats: e.target.checked})}
                      className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                  </div>
                  <div className="flex items-center justify-between p-3 border rounded-lg">
                    <Label className="cursor-pointer flex-1">Mostrar Citações</Label>
                    <input 
                      type="checkbox" 
                      checked={provinceSettings.showQuote}
                      onChange={(e) => setProvinceSettings({...provinceSettings, showQuote: e.target.checked})}
                      className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <Label>Intervalo (ms)</Label>
                    <div className="flex gap-2">
                      <Input 
                        type="number" 
                        value={provinceSettings.rotationInterval}
                        onChange={(e) => setProvinceSettings({...provinceSettings, rotationInterval: parseInt(e.target.value)})}
                      />
                      <Button onClick={updateProvinceGeneralSettings}>Salvar</Button>
                    </div>
                  </div>
                </div>
              </Card>

              {/* Provinces Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {provinces.map((province) => (
                  <Card key={province.id} className={`overflow-hidden ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white'} ${!province.isActive ? 'opacity-60 grayscale' : ''}`}>
                    <div className="relative h-48">
                      <img 
                        src={province.image} 
                        alt={province.name} 
                        className="w-full h-full object-cover transition-transform hover:scale-105 duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent"></div>
                      <div className="absolute bottom-4 left-4 text-white">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-2xl">{province.icon}</span>
                          <h3 className="text-xl font-bold">{province.name}</h3>
                        </div>
                        <p className="text-white/80 text-sm">{province.capital}</p>
                      </div>
                      <div className="absolute top-4 right-4">
                        <span className={`px-2 py-1 rounded text-xs font-bold ${province.isActive ? 'bg-green-500 text-white' : 'bg-gray-500 text-white'}`}>
                          {province.isActive ? 'ATIVO' : 'INATIVO'}
                        </span>
                      </div>
                    </div>
                    
                    <div className="p-4 space-y-4">
                      <div>
                        <p className="text-xs text-slate-500 uppercase font-bold mb-1">Descrição</p>
                        <p className={`text-sm line-clamp-2 ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                          {province.description}
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div className={`p-2 rounded ${darkMode ? 'bg-slate-700' : 'bg-slate-50'}`}>
                          <p className="text-xs text-slate-500">Clientes</p>
                          <p className="font-bold">{province.customers}</p>
                        </div>
                        <div className={`p-2 rounded ${darkMode ? 'bg-slate-700' : 'bg-slate-50'}`}>
                          <p className="text-xs text-slate-500">Lojas</p>
                          <p className="font-bold">{province.stores}</p>
                        </div>
                      </div>

                      <div className="flex gap-2 pt-2">
                        <Button 
                          onClick={() => handleProvinceEdit(province)}
                          className="flex-1" 
                          variant="outline"
                        >
                          ✏️ Editar
                        </Button>
                        <Button 
                          onClick={() => toggleProvinceVisibility(province.id)}
                          className={`flex-1 ${province.isActive ? 'text-red-500 hover:bg-red-50' : 'text-green-500 hover:bg-green-50'}`}
                          variant="outline"
                        >
                          {province.isActive ? '🚫 Desativar' : '✅ Ativar'}
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          </TabsContent>

          {/* Edit Province Modal */}
          <Dialog open={showProvinceModal} onOpenChange={setShowProvinceModal}>
            <DialogContent className={`max-w-2xl max-h-[90vh] overflow-y-auto ${darkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white'}`}>
              <DialogHeader>
                <DialogTitle>Editar Província: {editingProvince?.name}</DialogTitle>
              </DialogHeader>
              
              <div className="space-y-4 py-4">
                {/* Image Upload */}
                <div>
                  <Label>Imagem de Capa</Label>
                  <div className="mt-2 relative h-48 rounded-lg overflow-hidden border-2 border-dashed border-slate-300 group cursor-pointer">
                    {provinceImagePreview ? (
                      <img src={provinceImagePreview} className="w-full h-full object-cover" />
                    ) : (
                      <div className="flex items-center justify-center h-full text-slate-400">
                        Clique para alterar imagem
                      </div>
                    )}
                    <input 
                      type="file" 
                      onChange={handleProvinceImageSelect}
                      accept="image/*"
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white font-bold">
                      Alterar Imagem
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Capital</Label>
                    <Input 
                      value={provinceForm.capital || ''} 
                      onChange={(e) => setProvinceForm({...provinceForm, capital: e.target.value})}
                      className={darkMode ? 'bg-slate-800' : ''}
                    />
                  </div>
                  <div>
                    <Label>Marco (Landmark)</Label>
                    <Input 
                      value={provinceForm.landmark || ''} 
                      onChange={(e) => setProvinceForm({...provinceForm, landmark: e.target.value})}
                      className={darkMode ? 'bg-slate-800' : ''}
                    />
                  </div>
                </div>

                <div>
                  <Label>Descrição</Label>
                  <Input 
                    value={provinceForm.description || ''} 
                    onChange={(e) => setProvinceForm({...provinceForm, description: e.target.value})}
                    className={darkMode ? 'bg-slate-800' : ''}
                  />
                </div>

                <div>
                  <Label>Citação (Quote)</Label>
                  <Input 
                    value={provinceForm.quote || ''} 
                    onChange={(e) => setProvinceForm({...provinceForm, quote: e.target.value})}
                    className={darkMode ? 'bg-slate-800' : ''}
                  />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label>Clientes</Label>
                    <Input 
                      value={provinceForm.customers || ''} 
                      onChange={(e) => setProvinceForm({...provinceForm, customers: e.target.value})}
                      className={darkMode ? 'bg-slate-800' : ''}
                    />
                  </div>
                  <div>
                    <Label>Lojas</Label>
                    <Input 
                      type="number"
                      value={provinceForm.stores || ''} 
                      onChange={(e) => setProvinceForm({...provinceForm, stores: parseInt(e.target.value)})}
                      className={darkMode ? 'bg-slate-800' : ''}
                    />
                  </div>
                  <div>
                    <Label>Satisfação (%)</Label>
                    <Input 
                      type="number"
                      value={provinceForm.satisfaction || ''} 
                      onChange={(e) => setProvinceForm({...provinceForm, satisfaction: parseInt(e.target.value)})}
                      className={darkMode ? 'bg-slate-800' : ''}
                    />
                  </div>
                </div>
                
                <div className="flex justify-end gap-2 pt-4">
                  <Button variant="outline" onClick={() => setShowProvinceModal(false)}>Cancelar</Button>
                  <Button onClick={saveProvince} className="bg-blue-600 hover:bg-blue-700">Salvar Alterações</Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          {/* 2️⃣ EDITOR DE TEMA */}
          <TabsContent value="tema">
            <Card className={`p-6 ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white'}`}>
              <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-slate-800'} mb-6`}>Editor de Tema</h2>
              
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
                    className={`w-full mt-2 px-4 py-3 border rounded-md ${darkMode ? 'bg-slate-700 border-slate-600 text-white' : 'bg-white border-slate-300'}`}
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
            <Card className={`p-6 ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white'}`}>
              <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-slate-800'} mb-6`}>Controle de Conteúdo</h2>
              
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
                  <div className="mt-2">
                    <RichTextEditor
                      content={content.tagline}
                      onChange={(html) => setContent({ ...content, tagline: html })}
                    />
                  </div>
                  <p className="text-xs text-slate-500 mt-1">Use formatação rica para destacar seu slogan</p>
                </div>

                <div>
                  <Label className="text-base font-semibold">Texto do Rodapé</Label>
                  <textarea
                    value={content.footer_text}
                    onChange={(e) => setContent({ ...content, footer_text: e.target.value })}
                    className={`mt-2 w-full px-4 py-3 border rounded-md min-h-[100px] ${darkMode ? 'bg-slate-700 border-slate-600 text-white' : 'bg-white border-slate-300'}`}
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
                <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-slate-800'}`}>Zonas de Entrega</h2>
                <Button onClick={() => setShowDeliveryModal(true)} className="bg-green-600 hover:bg-green-700">
                  ➕ Nova Zona de Entrega
                </Button>
              </div>

              {/* Map Visualization */}
              <Card className={`p-6 ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white'}`}>
                <h3 className={`text-lg font-bold ${darkMode ? 'text-white' : 'text-slate-800'} mb-4`}>📍 Mapa de Zonas de Entrega - Luanda</h3>
                <DeliveryZoneMap zones={deliveryZones} center={[-8.8383, 13.2344]} zoom={12} />
              </Card>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {deliveryZones.map((zone) => (
                  <Card key={zone.id} className={`p-6 ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white'}`}>
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className={`text-lg font-bold ${darkMode ? 'text-white' : 'text-slate-800'}`}>{zone.zone_name}</h3>
                        <div className="mt-2 space-y-1">
                          <p className="text-lg font-bold text-blue-600">Taxa Base: {zone.delivery_price} Kzs</p>
                          {zone.price_per_km > 0 && (
                            <p className="text-sm text-green-600">+ {zone.price_per_km} Kzs/km</p>
                          )}
                        </div>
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
                  <Card className={`p-12 text-center col-span-3 ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white'}`}>
                    <p className={`${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Nenhuma zona de entrega criada ainda</p>
                  </Card>
                )}
              </div>
            </div>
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
                className={`w-full px-4 py-2 border rounded-md ${darkMode ? 'bg-slate-700 border-slate-600 text-white' : 'bg-white border-slate-300'}`}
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
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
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
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Taxa Base (Kzs)</Label>
                <Input
                  type="number"
                  value={deliveryForm.delivery_price}
                  onChange={(e) => setDeliveryForm({ ...deliveryForm, delivery_price: parseFloat(e.target.value) })}
                  min="0"
                  required
                />
              </div>
              <div>
                <Label>Preço por KM (Kzs/km)</Label>
                <Input
                  type="number"
                  value={deliveryForm.price_per_km}
                  onChange={(e) => setDeliveryForm({ ...deliveryForm, price_per_km: parseFloat(e.target.value) })}
                  min="0"
                  step="0.1"
                />
              </div>
            </div>
            
            {/* Map for drawing zone */}
            <div>
              <Label>Desenhar Zona no Mapa (Opcional)</Label>
              <div className="mt-2">
                <DeliveryZoneMap 
                  zones={[]} 
                  onZoneDrawn={(coords) => setDrawnCoordinates(coords)}
                  center={[-8.8383, 13.2344]} 
                  zoom={12} 
                />
              </div>
              {drawnCoordinates && (
                <p className="text-sm text-green-600 mt-2">✓ Zona desenhada com {drawnCoordinates.length} pontos</p>
              )}
            </div>
            
            <Button type="submit" className="w-full bg-green-600 hover:bg-green-700">
              Criar Zona
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Price Editing Modal */}
      <Dialog open={showPriceModal} onOpenChange={setShowPriceModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Editar Preço - {editingZone?.zone_name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>Novo Preço por Semana (Kzs)</Label>
              <Input
                type="number"
                value={newPrice}
                onChange={(e) => setNewPrice(parseFloat(e.target.value))}
                min="0"
                className="mt-2"
              />
            </div>
            <div className="flex gap-2">
              <Button onClick={handlePriceUpdate} className="flex-1 bg-blue-600 hover:bg-blue-700">
                💾 Salvar
              </Button>
              <Button onClick={() => setShowPriceModal(false)} variant="outline" className="flex-1">
                Cancelar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Bulk Actions Modal */}
      <Dialog open={showBulkModal} onOpenChange={setShowBulkModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {bulkAction === "approve" ? "Aprovar Campanhas" : "Rejeitar Campanhas"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <p className={darkMode ? 'text-slate-300' : 'text-slate-700'}>
              {bulkAction === "approve" 
                ? `Tem a certeza que deseja aprovar ${selectedCampaigns.length} campanha(s)?`
                : `Tem a certeza que deseja rejeitar ${selectedCampaigns.length} campanha(s)?`
              }
            </p>
            
            {bulkAction === "reject" && (
              <div>
                <Label>Motivo da Rejeição</Label>
                <textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  className={`mt-2 w-full px-4 py-3 border rounded-md min-h-[100px] ${darkMode ? 'bg-slate-700 border-slate-600 text-white' : 'bg-white border-slate-300'}`}
                  placeholder="Descreva o motivo..."
                />
              </div>
            )}
            
            <div className="flex gap-2">
              <Button 
                onClick={handleBulkAction} 
                className={`flex-1 ${bulkAction === "approve" ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}`}
              >
                {bulkAction === "approve" ? "✓ Confirmar Aprovação" : "✗ Confirmar Rejeição"}
              </Button>
              <Button onClick={() => setShowBulkModal(false)} variant="outline" className="flex-1">
                Cancelar
              </Button>
            </div>
          </div>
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
                  <div className={`p-2 ${darkMode ? 'bg-slate-600' : 'bg-white'} rounded`}>
                    <span className={`${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>Dimensões:</span>
                    <p className={`font-bold text-lg ${darkMode ? 'text-white' : 'text-slate-800'}`}>{selectedZone.width}x{selectedZone.height}px</p>
                  </div>
                  <div className={`p-2 ${darkMode ? 'bg-slate-600' : 'bg-white'} rounded`}>
                    <span className={`${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>Tamanho Máximo:</span>
                    <p className="font-bold text-lg text-red-600">{selectedZone.max_file_size_kb}KB</p>
                  </div>
                  <div className={`p-2 ${darkMode ? 'bg-slate-600' : 'bg-white'} rounded`}>
                    <span className={`${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>Formatos:</span>
                    <p className={`font-bold text-lg ${darkMode ? 'text-white' : 'text-slate-800'}`}>{selectedZone.allowed_formats.join(', ')}</p>
                  </div>
                  <div className={`p-2 ${darkMode ? 'bg-slate-600' : 'bg-white'} rounded`}>
                    <span className={`${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>Posição:</span>
                    <p className={`font-bold text-sm ${darkMode ? 'text-white' : 'text-slate-800'}`}>{selectedZone.description}</p>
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
                <div className={`p-4 ${darkMode ? 'bg-slate-700 border-slate-600' : 'bg-slate-50 border-slate-300'} rounded-lg border-2`}>
                  <h3 className={`font-bold ${darkMode ? 'text-white' : 'text-slate-800'} mb-3`}>👁️ Pré-visualização</h3>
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
              <div className={`p-4 ${darkMode ? 'bg-slate-700' : 'bg-slate-50'} rounded-lg`}>
                <h3 className={`font-bold ${darkMode ? 'text-white' : 'text-slate-800'} mb-3`}>Detalhes da Campanha</h3>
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
                <div className={`p-4 ${darkMode ? 'bg-slate-700 border-slate-600' : 'bg-white border-slate-200'} rounded-lg border-2`}>
                  <h3 className={`font-bold ${darkMode ? 'text-white' : 'text-slate-800'} mb-3`}>👁️ Pré-visualização do Anúncio</h3>
                  <div className="flex justify-center">
                    <img
                      src={selectedCampaign.ad_image}
                      alt="Campaign Preview"
                      className="max-w-full rounded shadow-lg border-2 border-blue-300"
                    />
                  </div>
                  {selectedCampaign.ad_url && (
                    <p className={`text-sm ${darkMode ? 'text-slate-300' : 'text-slate-600'} mt-3 text-center`}>
                      <strong>URL:</strong> <a href={selectedCampaign.ad_url} target="_blank" rel="noopener noreferrer" className={`${darkMode ? 'text-blue-400' : 'text-blue-600'} hover:underline`}>{selectedCampaign.ad_url}</a>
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
                  className={`mt-2 w-full px-4 py-3 border-2 rounded-lg min-h-[100px] focus:outline-none ${darkMode ? 'bg-slate-700 border-slate-600 text-white focus:border-blue-400' : 'bg-white border-slate-300 focus:border-blue-500'}`}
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

      {/* Image Gallery Modal */}
      {showImageGallery && galleryImages.length > 0 && (
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50">
          <button
            onClick={() => setShowImageGallery(false)}
            className="absolute top-4 right-4 bg-white/20 hover:bg-white/30 text-white p-2 rounded-full text-xl z-10"
          >
            ✕
          </button>
          
          <button
            onClick={() => setGalleryIndex(prev => prev > 0 ? prev - 1 : galleryImages.length - 1)}
            className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/20 hover:bg-white/30 text-white p-3 rounded-full text-2xl"
          >
            ←
          </button>
          
          <div className="max-w-4xl max-h-[80vh] flex flex-col items-center">
            <img
              src={galleryImages[galleryIndex]}
              alt={`Image ${galleryIndex + 1}`}
              className="max-w-full max-h-[70vh] object-contain rounded-lg shadow-2xl"
            />
            <div className="mt-4 text-white text-center">
              <p className="text-lg font-medium">{galleryIndex + 1} / {galleryImages.length}</p>
            </div>
            
            {/* Thumbnails */}
            {galleryImages.length > 1 && (
              <div className="flex gap-2 mt-4 overflow-x-auto max-w-full p-2">
                {galleryImages.map((img, idx) => (
                  <img
                    key={idx}
                    src={img}
                    alt={`Thumbnail ${idx + 1}`}
                    className={`w-16 h-12 object-cover rounded cursor-pointer transition-all ${
                      idx === galleryIndex ? 'ring-2 ring-white scale-110' : 'opacity-60 hover:opacity-100'
                    }`}
                    onClick={() => setGalleryIndex(idx)}
                  />
                ))}
              </div>
            )}
          </div>
          
          <button
            onClick={() => setGalleryIndex(prev => prev < galleryImages.length - 1 ? prev + 1 : 0)}
            className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/20 hover:bg-white/30 text-white p-3 rounded-full text-2xl"
          >
            →
          </button>
        </div>
      )}

      {/* Image Rejection Modal */}
      <Dialog open={showImageApprovalModal} onOpenChange={setShowImageApprovalModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Rejeitar Imagens</DialogTitle>
          </DialogHeader>
          
          {selectedApproval && (
            <div className="space-y-4">
              {/* Preview Images */}
              <div className="grid grid-cols-3 gap-2">
                {selectedApproval.images?.map((img, idx) => (
                  <img key={idx} src={img} alt={`Image ${idx + 1}`} className="w-full aspect-square object-cover rounded" />
                ))}
              </div>
              
              <div>
                <p className="font-medium mb-1">Peça: {selectedApproval.part_details?.title}</p>
                <p className="text-sm text-slate-500">Loja: {selectedApproval.store_owner_name}</p>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">Motivo da Rejeição *</label>
                <textarea
                  value={imageRejectionReason}
                  onChange={(e) => setImageRejectionReason(e.target.value)}
                  placeholder="Descreva o motivo da rejeição (ex: baixa qualidade, imagem irrelevante, etc.)"
                  className="w-full p-3 border rounded-lg resize-none h-24"
                />
              </div>
              
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setShowImageApprovalModal(false)}>
                  Cancelar
                </Button>
                <Button 
                  onClick={() => rejectImages(selectedApproval.id)}
                  className="bg-red-600 hover:bg-red-700"
                >
                  Confirmar Rejeição
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Category Edit Modal */}
      <Dialog open={showCategoryModal} onOpenChange={setShowCategoryModal}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingCategory ? 'Editar Categoria' : 'Nova Categoria'}</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">ID da Categoria *</label>
                <Input
                  value={categoryForm.category_id}
                  onChange={(e) => setCategoryForm({...categoryForm, category_id: e.target.value})}
                  placeholder="ex: Motor"
                  disabled={!!editingCategory}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Nome de Exibição *</label>
                <Input
                  value={categoryForm.category_name}
                  onChange={(e) => setCategoryForm({...categoryForm, category_name: e.target.value})}
                  placeholder="ex: Motor e Transmissão"
                />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Ícone</label>
                <Input
                  value={categoryForm.icon}
                  onChange={(e) => setCategoryForm({...categoryForm, icon: e.target.value})}
                  placeholder="ex: ⚙️"
                />
                <p className="text-xs text-slate-500 mt-1">Use um emoji</p>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Ordem</label>
                <Input
                  type="number"
                  value={categoryForm.order}
                  onChange={(e) => setCategoryForm({...categoryForm, order: parseInt(e.target.value) || 0})}
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1">Descrição</label>
              <Input
                value={categoryForm.description}
                onChange={(e) => setCategoryForm({...categoryForm, description: e.target.value})}
                placeholder="Descrição da categoria"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1">Imagem da Categoria</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setCategoryImageFile(e.target.files?.[0] || null)}
                className="w-full p-2 border rounded-lg"
              />
              {editingCategory?.image_url && !categoryImageFile && (
                <div className="mt-2">
                  <p className="text-xs text-slate-500 mb-1">Imagem atual:</p>
                  <img src={editingCategory.image_url} alt="Current" className="h-20 object-cover rounded" />
                </div>
              )}
            </div>
            
            <div className="flex gap-2 justify-end pt-4">
              <Button variant="outline" onClick={() => setShowCategoryModal(false)}>
                Cancelar
              </Button>
              <Button onClick={saveCategoryImage} className="bg-blue-600 hover:bg-blue-700">
                {editingCategory ? 'Atualizar' : 'Criar'} Categoria
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default NewAdminDashboard;
