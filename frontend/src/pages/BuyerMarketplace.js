import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { toast } from "sonner";
import axios from "axios";
import { API } from "@/App";
import BulkUploadModal from "@/components/BulkUploadModal";
import PartRequestsModal from "@/components/PartRequestsModal";
import FeaturedCarsCarousel from "@/components/FeaturedCarsCarousel";
import ProvinceHeroBanner from "@/components/ProvinceHeroBanner";
import AdDisplay, { BannerAd, InlineAd, AdSlotsContainer } from "@/components/AdDisplay";
import { SearchablePartsList, CAR_PARTS_LIST } from "@/components/Live3DStage";
import { CAR_DATABASE, GENERIC_CAR_IMAGE } from "@/data/CarDatabase";

// Real car parts images for categories (Keep existing)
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
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedQuality, setSelectedQuality] = useState("");
  const [showSearchResults, setShowSearchResults] = useState(false);
  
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
      if (searchQuery) params.append("q", searchQuery);
      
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

      {/* Enhanced Visual Search Modal */}
      <Dialog open={searchStep > 0} onOpenChange={(open) => !open && resetSearch()}>
        <DialogContent className="max-w-6xl w-full h-[85vh] bg-slate-900/95 backdrop-blur-2xl border border-white/10 text-white p-0 overflow-hidden flex flex-col">
          {/* Progress Bar */}
          <div className="h-1 bg-white/10 shrink-0">
            <div className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-500" style={{ width: `${(searchStep / 4) * 100}%` }}></div>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar p-8">
            <div className="max-w-5xl mx-auto">
              {/* Step Indicators */}
              <div className="flex justify-center gap-6 mb-8">
                {[
                  { id: 1, label: "Marca" },
                  { id: 2, label: "Modelo" },
                  { id: 3, label: "Categoria" },
                  { id: 4, label: "Qualidade" }
                ].map((step) => (
                  <div key={step.id} className="flex items-center gap-2">
                    <div className={`flex items-center justify-center w-8 h-8 rounded-full font-bold text-sm transition-all duration-300 ${searchStep >= step.id ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white' : 'bg-white/10 text-white/40'}`}>
                      {searchStep > step.id ? '✓' : step.id}
                    </div>
                    <span className={`text-sm ${searchStep >= step.id ? 'text-white' : 'text-white/40'}`}>{step.label}</span>
                  </div>
                ))}
              </div>

              {/* Step 1: Select Brand (Visual Grid) */}
              {searchStep === 1 && (
                <div className="animate-fadeIn">
                  <h3 className="text-2xl font-bold text-center mb-2">Selecione a Marca do Veículo</h3>
                  <p className="text-white/50 text-center mb-8">Escolha a marca do seu carro para continuar</p>
                  
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {Object.entries(CAR_DATABASE.brands).map(([name, brand]) => (
                      <button
                        key={name}
                        onClick={() => {
                          setSelectedBrand(name);
                          setSearchStep(2);
                        }}
                        className="group relative overflow-hidden rounded-xl bg-white/5 border border-white/10 hover:border-blue-500/50 transition-all duration-300 aspect-[4/3]"
                      >
                        {/* Background Hero Image */}
                        <div className="absolute inset-0">
                          <img 
                            src={brand.heroImage || GENERIC_CAR_IMAGE} 
                            alt={name}
                            className="w-full h-full object-cover opacity-40 group-hover:opacity-60 transition-opacity duration-500"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/50 to-transparent"></div>
                        </div>
                        
                        {/* Brand Logo & Name */}
                        <div className="absolute inset-0 flex flex-col items-center justify-center p-4 z-10">
                          <img 
                            src={brand.logo} 
                            alt={name}
                            className="w-12 h-12 object-contain mb-2 drop-shadow-lg"
                          />
                          <p className="text-white font-bold text-lg drop-shadow-md">{name}</p>
                        </div>
                      </button>
                    ))}
                    {/* Fallback for other brands without specific images */}
                    {Object.keys(CAR_DATABASE.brands).length < 15 && (
                      <button className="p-4 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 flex items-center justify-center">
                        <span className="text-white/60">Outras Marcas</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Step 2: Select Model (Visual Grid) */}
              {searchStep === 2 && (
                <div className="animate-fadeIn">
                  <h3 className="text-2xl font-bold text-center mb-2">Qual é o seu {selectedBrand}?</h3>
                  <p className="text-white/50 text-center mb-8">Selecione o modelo visualmente</p>
                  
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {/* Get models from CAR_DATABASE or fallback */}
                    {(CAR_DATABASE.brands[selectedBrand]?.models || []).map((model) => (
                      <button
                        key={model.name}
                        onClick={() => {
                          setSelectedModel(model.name);
                          setSearchStep(3);
                        }}
                        className="group relative overflow-hidden rounded-xl bg-white/5 border border-white/10 hover:border-blue-500/50 transition-all duration-300 aspect-video text-left"
                      >
                        <img 
                          src={model.image || GENERIC_CAR_IMAGE} 
                          alt={model.name}
                          className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent opacity-80 group-hover:opacity-60 transition-opacity"></div>
                        <div className="absolute bottom-0 left-0 right-0 p-4">
                          <p className="text-white font-bold text-lg">{model.name}</p>
                          <p className="text-white/60 text-xs">Selecionar este modelo →</p>
                        </div>
                      </button>
                    ))}
                  </div>

                  <button 
                    onClick={() => setSearchStep(1)}
                    className="mt-8 text-white/50 hover:text-white flex items-center gap-2 mx-auto"
                  >
                    ← Escolher outra marca
                  </button>
                </div>
              )}

              {/* Step 3: Select Category (Visual Grid) */}
              {searchStep === 3 && (
                <div className="animate-fadeIn">
                  <h3 className="text-2xl font-bold text-center mb-2">O que você procura?</h3>
                  <p className="text-white/50 text-center mb-8">Peças para {selectedBrand} {selectedModel}</p>
                  
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                    {CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        onClick={() => {
                          setSelectedCategory(cat.id);
                          setSearchStep(4);
                        }}
                        className="group relative overflow-hidden rounded-xl bg-white/5 border border-white/10 hover:border-blue-500/50 transition-all duration-300 aspect-square"
                      >
                        <img 
                          src={cat.image} 
                          alt={cat.name}
                          className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent"></div>
                        <div className="absolute bottom-0 left-0 right-0 p-3">
                          <p className="text-white font-bold text-sm leading-tight">{cat.name}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                  
                  <button 
                    onClick={() => setSearchStep(2)}
                    className="mt-8 text-white/50 hover:text-white flex items-center gap-2 mx-auto"
                  >
                    ← Escolher outro modelo
                  </button>
                </div>
              )}

              {/* Step 4: Quality (Cards) */}
              {searchStep === 4 && (
                <div className="animate-fadeIn max-w-2xl mx-auto">
                  <h3 className="text-2xl font-bold text-center mb-2">Preferência de Qualidade</h3>
                  <p className="text-white/50 text-center mb-8">Escolha o tipo de peça que deseja</p>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {QUALITIES.map((quality) => (
                      <button
                        key={quality.id}
                        onClick={() => setSelectedQuality(quality.id)}
                        className="p-6 rounded-2xl border text-left transition-all duration-300 hover:scale-105 border-white/10 bg-white/5 hover:bg-white/10 flex items-center justify-between group"
                      >
                        <div>
                          <div className={`inline-block px-3 py-1 rounded-full text-xs font-bold text-white bg-gradient-to-r ${quality.color} mb-3`}>
                            {quality.badge}
                          </div>
                          <p className="text-white font-bold text-lg">{quality.name}</p>
                        </div>
                        <div className="text-2xl opacity-0 group-hover:opacity-100 transition-opacity">→</div>
                      </button>
                    ))}
                  </div>
                  
                  <div className="mt-8 flex gap-4">
                    <Button 
                      onClick={() => setSearchStep(3)}
                      variant="outline"
                      className="flex-1 border-white/20 text-white hover:bg-white/10"
                    >
                      ← Voltar
                    </Button>
                    <Button 
                      onClick={() => {
                        executeSearch();
                        setSearchStep(0);
                      }}
                      className="flex-1 bg-gradient-to-r from-blue-500 to-purple-500 text-white font-bold"
                    >
                      🔍 Ver Resultados
                    </Button>
                  </div>
                </div>
              )}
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
                <div>
                  <h2 className="text-2xl font-bold text-white">Resultados da Busca</h2>
                  <p className="text-white/50 text-sm mt-1">
                    {selectedBrand} {selectedModel} • {CATEGORIES.find(c => c.id === selectedCategory)?.name || 'Todas Categorias'}
                  </p>
                </div>
                <Button onClick={resetSearch} variant="outline" className="border-white/20 text-white hover:bg-white/10">
                  Nova Busca
                </Button>
              </div>
              
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {filteredParts.map((part) => (
                  <Card key={part.id} className="group bg-white/5 border-white/10 hover:border-white/30 overflow-hidden transition-all hover:scale-105">
                    <div className="aspect-square overflow-hidden bg-white/5 relative">
                      <img 
                        src={part.images?.[0] || "https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?w=200&h=200&fit=crop"} 
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" 
                      />
                      <div className="absolute top-2 right-2 bg-black/60 text-white px-2 py-1 rounded text-xs backdrop-blur-sm">
                        {part.quality}
                      </div>
                    </div>
                    <div className="p-4">
                      <p className="text-white font-medium text-sm line-clamp-2 mb-2">{part.title || part.name}</p>
                      <div className="flex justify-between items-center">
                        <span className="text-lg font-bold text-blue-400">{formatPrice(part.price)}</span>
                        <Button onClick={() => addToCart(part)} size="sm" className="h-8 w-8 rounded-full bg-blue-600 hover:bg-blue-700 p-0">+</Button>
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
          <div className="text-center py-8">
            <div className="text-4xl mb-4">🚗</div>
            <h3 className="text-xl font-bold mb-2">Minha Garagem</h3>
            <p className="text-white/50">Gerencie seus veículos aqui para buscas mais rápidas.</p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default BuyerMarketplace;