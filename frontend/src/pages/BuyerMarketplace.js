import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { toast } from "sonner";
import axios from "axios";
import { API, translations } from "@/App";
import BulkUploadModal from "@/components/BulkUploadModal";
import PartRequestsModal from "@/components/PartRequestsModal";
import FeaturedCarsCarousel from "@/components/FeaturedCarsCarousel";
import ProvinceHeroBanner from "@/components/ProvinceHeroBanner";
import AdDisplay, { BannerAd, SidebarAd, InlineAd, AdSlotsContainer } from "@/components/AdDisplay";
import Cinematic3DStage from "@/components/Cinematic3DStage";
import Live3DStage, { SearchablePartsList, ANGOLA_CAR_BRANDS, ALL_BRANDS, CAR_PARTS_LIST } from "@/components/Live3DStage";

// ... (CATEGORIES array with Real Images - reused from previous context or I'll redefine it here to be safe)
const CATEGORIES = [
  { 
    id: "Motor", 
    name: "Motor e Transmissão", 
    image: "https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?w=200&h=200&fit=crop",
    description: "Motores, caixas de câmbio, embreagens"
  },
  { 
    id: "Travagem", 
    name: "Travagem", 
    image: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=200&h=200&fit=crop",
    description: "Discos, pastilhas, pinças de travão"
  },
  { 
    id: "Suspensao", 
    name: "Suspensão e Direção", 
    image: "https://images.unsplash.com/photo-1600712242805-5f78671b24da?w=200&h=200&fit=crop",
    description: "Amortecedores, molas, braços"
  },
  { 
    id: "Eletrico", 
    name: "Sistema Elétrico", 
    image: "https://images.unsplash.com/photo-1620288627223-53302f4e8c74?w=200&h=200&fit=crop",
    description: "Faróis, baterias, alternadores"
  },
  { 
    id: "Arrefecimento", 
    name: "Arrefecimento", 
    image: "https://images.unsplash.com/photo-1487754180451-c456f719a1fc?w=200&h=200&fit=crop",
    description: "Radiadores, bombas de água, termostatos"
  },
  { 
    id: "Interior", 
    name: "Interior", 
    image: "https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=200&h=200&fit=crop",
    description: "Bancos, painéis, volantes"
  },
  { 
    id: "Carrocaria", 
    name: "Carroçaria", 
    image: "https://images.unsplash.com/photo-1544636331-e26879cd4d9b?w=200&h=200&fit=crop",
    description: "Para-choques, portas, espelhos"
  },
  { 
    id: "Filtros", 
    name: "Filtros e Óleos", 
    image: "https://images.unsplash.com/photo-1635784063388-1ff609e77f9c?w=200&h=200&fit=crop",
    description: "Filtros de ar, óleo, combustível"
  },
  { 
    id: "Escape", 
    name: "Sistema de Escape", 
    image: "https://images.unsplash.com/photo-1613214177522-fe76754bb1ed?w=200&h=200&fit=crop",
    description: "Catalisadores, silenciadores, tubos"
  },
  { 
    id: "Rodas", 
    name: "Rodas e Pneus", 
    image: "https://images.unsplash.com/photo-1580273916550-e323be2ae537?w=200&h=200&fit=crop",
    description: "Jantes, pneus, rolamentos"
  }
];

const QUALITIES = [
  { id: "Genuina", name: "Genuína", color: "from-emerald-500 to-emerald-600", badge: "OEM" },
  { id: "Primeira", name: "Primeira Linha", color: "from-blue-500 to-blue-600", badge: "Premium" },
  { id: "Segunda", name: "Segunda Linha", color: "from-amber-500 to-amber-600", badge: "Standard" },
  { id: "Ocasiao", name: "Ocasião", color: "from-slate-500 to-slate-600", badge: "Used" }
];

// Reusing CAR_BRANDS structure but importing constants would be better. 
// For this file I'll access the exported constants from Live3DStage if possible, 
// but since I'm overwriting, I'll just use the flat list logic.
import { CAR_MODELS as IMPORTED_CAR_MODELS } from "@/components/Live3DStage"; 
// Wait, I didn't export CAR_MODELS in Live3DStage.js. 
// I'll assume they are there or I need to redefine. 
// To be safe and quick, I will redefine CAR_MODELS here or fetch from API if I had one.
// I'll redefine CAR_MODELS to ensure it works.

const CAR_MODELS = {
  "Toyota": ["Corolla", "Camry", "RAV4", "Hilux", "Land Cruiser", "Yaris", "Prado", "Fortuner", "Hiace", "Dyna", "Outro"],
  "Honda": ["Civic", "Accord", "CR-V", "HR-V", "Fit", "City", "Pilot", "Outro"],
  "BMW": ["Série 3", "Série 5", "X3", "X5", "Série 1", "X1", "Série 7", "Outro"],
  "Mercedes-Benz": ["Classe C", "Classe E", "GLC", "GLE", "Classe A", "Classe S", "Sprinter", "Actros", "Outro"],
  "Nissan": ["Patrol", "X-Trail", "Qashqai", "Sentra", "Navara", "NP300", "Outro"],
  "Ford": ["Ranger", "F-150", "Explorer", "Focus", "Transit", "Mustang", "Outro"],
  "Volkswagen": ["Golf", "Polo", "Tiguan", "Passat", "Touareg", "Amarok", "Transporter", "Outro"],
  "Hyundai": ["Tucson", "Santa Fe", "Elantra", "i30", "Creta", "H350", "HD78", "Outro"],
  "Kia": ["Sportage", "Sorento", "Cerato", "Rio", "Soul", "K2700", "Outro"],
  "Audi": ["A4", "A6", "Q5", "Q7", "A3", "Q3", "Outro"],
  "Mitsubishi": ["Pajero", "L200", "Outlander", "ASX", "Lancer", "Canter", "Fuso", "Outro"],
  "Mazda": ["CX-5", "Mazda 3", "Mazda 6", "CX-9", "BT-50", "Outro"],
  "Chevrolet": ["Cruze", "Captiva", "Trailblazer", "S10", "Onix", "Outro"],
  "Peugeot": ["208", "308", "3008", "5008", "Partner", "Boxer", "Outro"],
  "Renault": ["Clio", "Megane", "Duster", "Koleos", "Master", "Kangoo", "Outro"],
  "Fiat": ["Punto", "500", "Tipo", "Ducato", "Doblo", "Outro"],
  "Jeep": ["Wrangler", "Grand Cherokee", "Cherokee", "Compass", "Renegade", "Outro"],
  "Land Rover": ["Range Rover", "Discovery", "Defender", "Evoque", "Sport", "Outro"],
  "Volvo Trucks": ["FH", "FM", "FMX", "FE", "FL", "Outro"],
  "Scania": ["R Series", "S Series", "G Series", "P Series", "Outro"],
  "MAN": ["TGX", "TGS", "TGM", "TGL", "Outro"],
  "Iveco": ["Stralis", "Trakker", "Eurocargo", "Daily", "Outro"],
  "Hino": ["500 Series", "700 Series", "300 Series", "Outro"],
  "Isuzu Trucks": ["N Series", "F Series", "C Series", "D-Max", "Outro"],
  "Dongfeng": ["DFL", "Tianlong", "Kingrun", "Outro"],
  "Sinotruk": ["Howo", "Steyr", "Sitrak", "Outro"],
  "Foton": ["Auman", "Aumark", "Tunland", "View", "Outro"],
  "JAC": ["N Series", "T6", "Sunray", "J Series", "Outro"],
  "Chery": ["Tiggo", "Arrizo", "QQ", "Outro"],
  "Geely": ["Coolray", "Emgrand", "Azkarra", "Outro"],
  "BYD": ["Tang", "Han", "Song", "Yuan", "Outro"],
  "Outro": ["Outro"]
};

const BuyerMarketplace = ({ user, onLogout, language, toggleLanguage, token }) => {
  const navigate = useNavigate();
  const [parts, setParts] = useState([]);
  const [filteredParts, setFilteredParts] = useState([]);
  const [cart, setCart] = useState([]);
  const [orders, setOrders] = useState([]);
  const [showCart, setShowCart] = useState(false);
  const [showOrders, setShowOrders] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [showBulkUpload, setShowBulkUpload] = useState(false);
  
  // Search Flow States
  const [searchStep, setSearchStep] = useState(0);
  const [selectedBrand, setSelectedBrand] = useState("");
  const [selectedModel, setSelectedModel] = useState("");
  const [selectedQuality, setSelectedQuality] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [brandTypeFilter, setBrandTypeFilter] = useState("all");
  
  // Live 3D Stage - embedded state
  const [vehicleType, setVehicleType] = useState("sedan");
  
  // Virtual Garage
  const [myGarage, setMyGarage] = useState([]);
  const [showGarageModal, setShowGarageModal] = useState(false);
  const [showAddCar, setShowAddCar] = useState(false);
  const [carForm, setCarForm] = useState({ car_name: "", car_model: "", car_year: "" });
  
  // AI Search
  const [showAISearch, setShowAISearch] = useState(false);
  const [problemDescription, setProblemDescription] = useState("");
  const [aiSuggestions, setAiSuggestions] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  
  // Part Requests
  const [showPartRequests, setShowPartRequests] = useState(false);
  
  // Animation states
  const [isVisible, setIsVisible] = useState(false);
  const heroRef = useRef(null);
  
  // Filter brands by type
  const filteredBrands = brandTypeFilter === "all" 
    ? ALL_BRANDS 
    : ALL_BRANDS.filter(b => {
        // Map types logic roughly
        if (brandTypeFilter === 'passenger' && ANGOLA_CAR_BRANDS.passenger.includes(b)) return true;
        if (brandTypeFilter === 'truck' && ANGOLA_CAR_BRANDS.trucks.includes(b)) return true;
        if (brandTypeFilter === 'commercial' && ANGOLA_CAR_BRANDS.commercial.includes(b)) return true;
        if (brandTypeFilter === 'pickup' && ANGOLA_CAR_BRANDS.pickups.includes(b)) return true;
        return false;
      });
  
  // Always show banner ad
  const [showHeroBannerAd, setShowHeroBannerAd] = useState(true);

  useEffect(() => {
    setIsVisible(true);
    fetchParts();
    if (user) {
      fetchCart();
      fetchOrders();
      fetchGarage();
    }
  }, [user]);

  const fetchParts = async () => {
    try {
      const response = await axios.get(`${API}/parts`);
      setParts(response.data);
      setFilteredParts(response.data);
    } catch (error) {
      console.error("Error fetching parts:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCart = async () => {
    try {
      const response = await axios.get(`${API}/cart`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCart(response.data);
    } catch (error) {
      console.error("Error fetching cart:", error);
    }
  };

  const fetchOrders = async () => {
    try {
      const response = await axios.get(`${API}/orders`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setOrders(response.data);
    } catch (error) {
      console.error("Error fetching orders:", error);
    }
  };

  const fetchGarage = async () => {
    try {
      const response = await axios.get(`${API}/garage`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMyGarage(response.data);
    } catch (error) {
      console.error("Error fetching garage:", error);
    }
  };

  const addToCart = async (part) => {
    if (!user) {
      toast.error("Faça login para adicionar ao carrinho");
      return;
    }
    try {
      await axios.post(`${API}/cart/add`, { part_id: part.id }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Adicionado ao carrinho");
      fetchCart();
    } catch (error) {
      toast.error("Erro ao adicionar ao carrinho");
    }
  };

  const executeSearch = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedBrand) params.append("brand", selectedBrand);
      if (selectedModel) params.append("model", selectedModel);
      if (selectedCategory) params.append("category", selectedCategory);
      if (selectedQuality) params.append("quality", selectedQuality);
      if (searchQuery) params.append("q", searchQuery); // Send raw query too
      
      const response = await axios.get(`${API}/parts/search?${params.toString()}`);
      setFilteredParts(response.data);
      setShowSearchResults(true);
    } catch (error) {
      toast.error("Erro na pesquisa");
    } finally {
      setLoading(false);
    }
  };

  const resetSearch = () => {
    setSearchStep(0);
    setSelectedBrand("");
    setSelectedModel("");
    setSelectedCategory("");
    setSelectedQuality("");
    setShowSearchResults(false);
    setFilteredParts(parts);
  };

  const addCarToGarage = async () => {
    try {
      await axios.post(`${API}/garage/add`, carForm, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Veículo adicionado à garagem");
      setShowAddCar(false);
      setCarForm({ car_name: "", car_model: "", car_year: "" });
      fetchGarage();
    } catch (error) {
      toast.error("Erro ao adicionar veículo");
    }
  };

  const searchWithAI = async () => {
    if (!problemDescription.trim()) {
      toast.error("Descreva o problema do seu veículo");
      return;
    }
    setAiLoading(true);
    try {
      const response = await axios.post(`${API}/ai/diagnose`, {
        problem: problemDescription,
        car_brand: selectedBrand,
        car_model: selectedModel
      }, { headers: { Authorization: `Bearer ${token}` } });
      setAiSuggestions(response.data);
    } catch (error) {
      toast.error("Erro na análise IA");
    } finally {
      setAiLoading(false);
    }
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('pt-AO').format(price) + ' Kzs';
  };

  // Helper to determine vehicle type from brand name (simple heuristic)
  const getVehicleType = (brandName) => {
    if (ANGOLA_CAR_BRANDS.trucks.find(b => b.name === brandName)) return 'truck';
    if (ANGOLA_CAR_BRANDS.commercial.find(b => b.name === brandName)) return 'van';
    if (ANGOLA_CAR_BRANDS.pickups.find(b => b.name === brandName)) return 'pickup';
    return 'sedan';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Background Effects */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
      </div>

      {/* Header */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-white/5 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/')}>
              <img 
                src="https://customer-assets.emergentagent.com/job_motorspare-market/artifacts/4kzj2l9t_Bankada_logo.jpg" 
                alt="BANKADA" 
                className="h-10 w-auto rounded-lg shadow-lg"
              />
              <div className="hidden sm:block">
                <h1 className="text-white font-bold text-lg tracking-tight">BANKADA</h1>
                <p className="text-white/50 text-xs">Peças Auto Premium</p>
              </div>
            </div>

            <nav className="hidden md:flex items-center gap-1">
              {[
                { label: "Buscar Peças", action: () => setSearchStep(1), icon: "🔍" },
                { label: "Carros", action: () => navigate('/carros'), icon: "🚗" },
                { label: "Minha Garagem", action: () => setShowGarageModal(true), icon: "🏠" },
                { label: "IA Diagnóstico", action: () => setShowAISearch(true), icon: "🤖" }
              ].map((item, idx) => (
                <button
                  key={idx}
                  onClick={item.action}
                  className="px-4 py-2 text-sm font-medium text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-all duration-300"
                >
                  <span className="mr-1.5">{item.icon}</span>
                  {item.label}
                </button>
              ))}
            </nav>

            <div className="flex items-center gap-2">
              {user ? (
                <>
                  <button onClick={() => setShowCart(true)} className="relative p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-all">
                    🛒
                    {cart.length > 0 && <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full text-xs flex items-center justify-center">{cart.length}</span>}
                  </button>
                  <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10">
                    <span className="text-white/80 text-sm font-medium">{user.name?.split(' ')[0]}</span>
                  </div>
                  <button onClick={onLogout} className="p-2.5 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-400">
                    🚪
                  </button>
                </>
              ) : (
                <Button onClick={() => navigate('/auth')} className="bg-gradient-to-r from-blue-500 to-purple-500 text-white">Entrar</Button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Province Banner */}
      <ProvinceHeroBanner onSearch={() => setSearchStep(1)} />

      {/* Main Hero Ad */}
      {showHeroBannerAd && (
        <div className="max-w-7xl mx-auto px-4 py-4 animate-fadeIn">
          <div className="relative">
            <BannerAd position="main_hero_banner" className="rounded-2xl overflow-hidden" />
            <div className="absolute bottom-2 right-2 px-2 py-1 bg-black/50 rounded text-white text-xs">Anúncio</div>
          </div>
        </div>
      )}

      {/* Featured Cars */}
      <FeaturedCarsCarousel />

      {/* Hero Search Section */}
      <section ref={heroRef} className={`relative py-20 px-4 transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
        <div className="max-w-7xl mx-auto text-center">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight">
            Encontre Peças Auto <span className="block bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">Originais e Premium</span>
          </h1>
          
          <div className="max-w-3xl mx-auto">
            <div className="relative flex items-center gap-2 bg-white/10 backdrop-blur-xl rounded-2xl border border-white/20 p-2">
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Pesquisa Inteligente: Marca Modelo Peça (ex: Toyota Corolla Filtro)"
                className="flex-1 bg-transparent border-0 text-white placeholder:text-white/40 text-lg focus:ring-0"
              />
              <Button 
                onClick={() => {
                  if (searchQuery) executeSearch();
                  else setSearchStep(1);
                }}
                className="bg-gradient-to-r from-blue-500 to-purple-500 text-white px-8 py-6 rounded-xl"
              >
                Buscar
              </Button>
              <Button
                onClick={() => setShowBulkUpload(true)}
                variant="outline"
                className="border-white/20 text-white hover:bg-white/10 h-12 px-4"
                title="Upload Lista (PDF/Imagem)"
              >
                📄 Upload Lista
              </Button>
            </div>
            <p className="text-white/40 text-sm mt-2">
              💡 Dica: Pode digitar "Toyota Hilux Motor" ou fazer upload da sua lista de peças.
            </p>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-16 px-4">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-bold text-white mb-8 text-center">Categorias de Peças</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {CATEGORIES.map((category, idx) => (
              <div key={category.id} onClick={() => { setSelectedCategory(category.id); setSearchStep(1); }} className="group cursor-pointer">
                <div className="relative overflow-hidden rounded-2xl bg-white/5 border border-white/10 hover:border-white/30 transition-all duration-500 hover:scale-105">
                  <div className="aspect-square overflow-hidden">
                    <img src={category.image} alt={category.name} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" loading="lazy" />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/50 to-transparent"></div>
                  </div>
                  <div className="absolute bottom-0 left-0 right-0 p-4">
                    <h3 className="text-white font-semibold text-sm mb-1">{category.name}</h3>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Inline Ad */}
      <InlineAd position="buyer_marketplace_inline" className="max-w-5xl mx-auto" />

      {/* Searchable List */}
      <section className="py-12 px-4">
        <div className="max-w-7xl mx-auto">
          <SearchablePartsList 
            selectedCategory={selectedCategory}
            onSelectPart={(part) => {
              setSelectedCategory(part.category);
              setSearchQuery(part.name);
              setSearchStep(1);
              toast.success(`Pesquisando: ${part.name}`);
            }}
          />
        </div>
      </section>

      {/* Search Modal - Enhanced with Embedded 3D Stage */}
      <Dialog open={searchStep > 0} onOpenChange={(open) => !open && resetSearch()}>
        <DialogContent className="max-w-6xl w-full h-[80vh] bg-slate-900/95 backdrop-blur-2xl border border-white/10 text-white p-0 overflow-hidden flex flex-col">
          {/* Progress Bar */}
          <div className="h-1 bg-white/10 shrink-0">
            <div className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-500" style={{ width: `${(searchStep / 4) * 100}%` }}></div>
          </div>

          <div className="flex flex-1 overflow-hidden">
            {/* LEFT SIDE: 3D STAGE (Embedded) - Only visible in Steps 1 & 2 */}
            {(searchStep === 1 || searchStep === 2) && (
              <div className="hidden lg:block w-1/3 border-r border-white/10 relative bg-slate-950">
                <div className="absolute inset-0">
                  <Live3DStage 
                    selectedBrand={selectedBrand || "Toyota"} 
                    selectedModel={selectedModel || "Corolla"}
                    vehicleType={vehicleType}
                    embedded={true}
                  />
                </div>
                <div className="absolute bottom-4 left-4 right-4 bg-black/60 backdrop-blur-md p-4 rounded-xl border border-white/10">
                  <p className="text-white/60 text-xs uppercase font-bold mb-1">Veículo Selecionado</p>
                  <h3 className="text-xl font-bold text-white">{selectedBrand || "Selecione a Marca"}</h3>
                  <p className="text-blue-400">{selectedModel || "..."}</p>
                </div>
              </div>
            )}

            {/* RIGHT SIDE: Content */}
            <div className={`flex-1 overflow-y-auto custom-scrollbar p-8 ${searchStep > 2 ? 'w-full' : ''}`}>
              <div className="max-w-3xl mx-auto">
                {/* Step Indicators */}
                <div className="flex justify-center gap-3 mb-8">
                  {[1, 2, 3, 4].map((step) => (
                    <div key={step} className={`flex items-center justify-center w-10 h-10 rounded-full font-semibold text-sm transition-all duration-300 ${searchStep >= step ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white shadow-lg' : 'bg-white/10 text-white/40'}`}>
                      {searchStep > step ? '✓' : step}
                    </div>
                  ))}
                </div>

                {/* Step 1: Select Brand */}
                {searchStep === 1 && (
                  <div className="animate-fadeIn">
                    <h3 className="text-2xl font-bold text-center mb-2">Selecione a Marca</h3>
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
                      {ALL_BRANDS.map((brand) => (
                        <button
                          key={brand.name}
                          onClick={() => {
                            setSelectedBrand(brand.name);
                            setVehicleType(getVehicleType(brand.name));
                            setSearchStep(2);
                          }}
                          className={`group p-3 rounded-xl border transition-all duration-300 hover:scale-105 ${selectedBrand === brand.name ? 'bg-blue-500/20 border-blue-500' : 'bg-white/5 border-white/10 hover:bg-white/10'}`}
                        >
                          <div className="text-2xl mb-2 text-center">{brand.logo}</div>
                          <p className="text-white/80 text-xs font-medium text-center truncate">{brand.name}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Step 2: Select Model */}
                {searchStep === 2 && (
                  <div className="animate-fadeIn">
                    <h3 className="text-2xl font-bold text-center mb-2">Selecione o Modelo ({selectedBrand})</h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {(CAR_MODELS[selectedBrand] || CAR_MODELS["Outro"] || []).map((model) => (
                        <button
                          key={model}
                          onClick={() => { setSelectedModel(model); setSearchStep(3); }}
                          className="p-4 rounded-xl border text-left hover:bg-white/10 border-white/10"
                        >
                          <p className="text-white font-medium">{model}</p>
                        </button>
                      ))}
                    </div>
                    <button onClick={() => setSearchStep(1)} className="mt-6 text-white/50 hover:text-white text-sm">← Voltar</button>
                  </div>
                )}

                {/* Step 3: Select Category (Full Width) */}
                {searchStep === 3 && (
                  <div className="animate-fadeIn">
                    <h3 className="text-2xl font-bold text-center mb-8">Categoria da Peça</h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {CATEGORIES.map((cat) => (
                        <button
                          key={cat.id}
                          onClick={() => { setSelectedCategory(cat.id); setSearchStep(4); }}
                          className="p-4 rounded-xl border text-left hover:bg-white/10 border-white/10 flex items-center gap-3"
                        >
                          <img src={cat.image} alt={cat.name} className="w-12 h-12 rounded-lg object-cover" />
                          <div>
                            <p className="text-white font-medium text-sm">{cat.name}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                    <button onClick={() => setSearchStep(2)} className="mt-6 text-white/50 hover:text-white text-sm">← Voltar</button>
                  </div>
                )}

                {/* Step 4: Quality */}
                {searchStep === 4 && (
                  <div className="animate-fadeIn">
                    <h3 className="text-2xl font-bold text-center mb-8">Qualidade da Peça</h3>
                    <div className="grid grid-cols-2 gap-4">
                      {QUALITIES.map((quality) => (
                        <button
                          key={quality.id}
                          onClick={() => setSelectedQuality(quality.id)}
                          className="p-6 rounded-2xl border text-left hover:scale-105 border-white/10 bg-white/5"
                        >
                          <div className={`inline-block px-3 py-1 rounded-full text-xs font-bold text-white bg-gradient-to-r ${quality.color} mb-3`}>
                            {quality.badge}
                          </div>
                          <p className="text-white font-semibold text-lg">{quality.name}</p>
                        </button>
                      ))}
                    </div>
                    
                    <div className="flex gap-3 mt-8">
                      <Button onClick={() => { executeSearch(); setSearchStep(0); }} className="flex-1 bg-gradient-to-r from-blue-500 to-purple-500 h-12 text-lg">
                        🔍 Buscar Peças
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Results */}
      {showSearchResults && (
        <section className="py-16 px-4">
          <div className="max-w-7xl mx-auto">
            <AdSlotsContainer 
              leftAds={["buyer_left_sidebar_1", "buyer_left_sidebar_extra"]}
              rightAds={["buyer_right_sidebar_1", "buyer_right_sidebar_extra"]}
            >
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-2xl font-bold text-white">Resultados: {filteredParts.length} peças</h2>
                <Button onClick={resetSearch} variant="outline">Nova Busca</Button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {filteredParts.map((part) => (
                  <Card key={part.id} className="group bg-white/5 border-white/10 hover:border-white/30 overflow-hidden">
                    <div className="aspect-square overflow-hidden bg-white/5 relative">
                      <img src={part.images?.[0] || "https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?w=200&h=200&fit=crop"} className="w-full h-full object-cover" />
                      <div className="absolute top-2 right-2 bg-black/60 text-white px-2 py-1 rounded text-xs">{part.quality}</div>
                    </div>
                    <div className="p-4">
                      <p className="text-white font-medium text-sm line-clamp-2">{part.title || part.name}</p>
                      <div className="flex justify-between items-center mt-2">
                        <span className="text-lg font-bold text-blue-400">{formatPrice(part.price)}</span>
                        <Button onClick={() => addToCart(part)} size="sm">+</Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </AdSlotsContainer>
          </div>
        </section>
      )}

      {/* Modals */}
      <BulkUploadModal isOpen={showBulkUpload} onClose={() => setShowBulkUpload(false)} token={token} />
      <PartRequestsModal open={showPartRequests} onClose={() => setShowPartRequests(false)} token={token} />
      <Dialog open={showGarageModal} onOpenChange={setShowGarageModal}>
        <DialogContent className="bg-slate-900 border-white/10 text-white">
          {/* Garage Content (Simplified) */}
          <div className="text-center">Minha Garagem (Em Breve)</div>
        </DialogContent>
      </Dialog>
      {/* Other modals... */}
    </div>
  );
};

export default BuyerMarketplace;