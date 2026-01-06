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
import { SearchablePartsList } from "@/components/Live3DStage";
import { CAR_DATABASE, GENERIC_CAR_IMAGE } from "@/data/CarDatabase";
import AdvancedSearchBar from "@/components/AdvancedSearchBar";

// Categories with Real Images
const CATEGORIES = [
  { id: "Motor", name: "Motor e Transmissão", image: "https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?w=200&h=200&fit=crop" },
  { id: "Travagem", name: "Travagem", image: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=200&h=200&fit=crop" },
  { id: "Suspensao", name: "Suspensão", image: "https://images.unsplash.com/photo-1600712242805-5f78671b24da?w=200&h=200&fit=crop" },
  { id: "Eletrico", name: "Elétrico", image: "https://images.unsplash.com/photo-1620288627223-53302f4e8c74?w=200&h=200&fit=crop" },
  { id: "Arrefecimento", name: "Arrefecimento", image: "https://images.unsplash.com/photo-1487754180451-c456f719a1fc?w=200&h=200&fit=crop" },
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
  const [showCart, setShowCart] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showBulkUpload, setShowBulkUpload] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  
  // Restored State Variables
  const [searchStep, setSearchStep] = useState(0);
  const [selectedBrand, setSelectedBrand] = useState("");
  const [selectedModel, setSelectedModel] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedQuality, setSelectedQuality] = useState("");
  const [showSearchResults, setShowSearchResults] = useState(false); // Used by Visual Search
  
  const [showGarageModal, setShowGarageModal] = useState(false);
  const [myGarage, setMyGarage] = useState([]);
  const [showAddCar, setShowAddCar] = useState(false);
  const [carForm, setCarForm] = useState({ car_name: "", car_model: "", car_year: "" });
  
  const [showAISearch, setShowAISearch] = useState(false);
  const [problemDescription, setProblemDescription] = useState("");
  const [aiSuggestions, setAiSuggestions] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  
  const [showPartRequests, setShowPartRequests] = useState(false);

  // Animation states
  const [isVisible, setIsVisible] = useState(false);
  const heroRef = useRef(null);

  useEffect(() => {
    setIsVisible(true);
    fetchParts();
    if (user) {
      fetchCart();
      fetchGarage();
    }
  }, [user]);

  const fetchParts = async () => {
    try {
      const response = await axios.get(`${API}/car-parts`);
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

  // Advanced Search Handler (from Search Bar)
  const handleAdvancedSearch = async (filters) => {
    // Determine if we are searching (any filter active or query present)
    const hasActiveSearch = !!filters.q || !!filters.car_brand || !!filters.car_model || !!filters.quality;
    setIsSearching(hasActiveSearch);
    
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.q) params.append("q", filters.q);
      if (filters.car_brand) params.append("car_brand", filters.car_brand);
      if (filters.car_model) params.append("car_model", filters.car_model);
      if (filters.car_year) params.append("car_year", filters.car_year);
      if (filters.quality) params.append("quality", filters.quality);
      
      const response = await axios.get(`${API}/car-parts/search?${params.toString()}`);
      setFilteredParts(response.data);
      
      // Scroll to results only if searching
      if (hasActiveSearch) {
        document.getElementById('results')?.scrollIntoView({ behavior: 'smooth' });
      }
    } catch (error) {
      console.error("Search error:", error);
      toast.error("Erro na pesquisa");
    } finally {
      setLoading(false);
    }
  };

  // Visual Search Execution (from Modal)
  const executeVisualSearch = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedBrand) params.append("car_brand", selectedBrand);
      if (selectedModel) params.append("car_model", selectedModel);
      if (selectedCategory) params.append("category", selectedCategory);
      if (selectedQuality) params.append("quality", selectedQuality);
      
      const response = await axios.get(`${API}/car-parts/search?${params.toString()}`);
      setFilteredParts(response.data);
      setIsSearching(true);
      
      // Close modal and scroll
      setSearchStep(0);
      document.getElementById('results')?.scrollIntoView({ behavior: 'smooth' });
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
      const response = await axios.post(`${API}/search/ai-problem`, {
        problem: problemDescription
      }, { 
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        } 
      });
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
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white font-sans">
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

            {/* Navigation - Restored & Visible */}
            <nav className="flex items-center gap-1 overflow-x-auto no-scrollbar mx-2 md:mx-4">
              {[
                { label: "Buscar Peças", action: () => setSearchStep(1), icon: "🔍" },
                { label: "Carros", action: () => navigate('/carros'), icon: "🚗" },
                { label: "Minha Garagem", action: () => setShowGarageModal(true), icon: "🏠" },
                { label: "IA Diagnóstico", action: () => setShowAISearch(true), icon: "🤖" }
              ].map((item, idx) => (
                <button
                  key={idx}
                  onClick={item.action}
                  className="px-3 py-2 text-sm font-medium text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-all duration-300 whitespace-nowrap flex items-center gap-1.5"
                >
                  <span>{item.icon}</span>
                  {item.label}
                </button>
              ))}
            </nav>

            <div className="flex items-center gap-4">
              <Button onClick={() => setShowBulkUpload(true)} variant="outline" className="border-white/20 text-white hover:bg-white/10 hidden md:flex">
                📄 Upload Lista
              </Button>
              {user ? (
                <button onClick={() => setShowCart(true)} className="relative p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-all">
                  🛒
                  {cart.length > 0 && <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full text-xs flex items-center justify-center">{cart.length}</span>}
                </button>
              ) : (
                <Button onClick={() => navigate('/auth')} className="bg-blue-600 hover:bg-blue-700">Entrar</Button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Province Banner */}
      <ProvinceHeroBanner onSearch={() => {}} />

      {/* Main Hero Ad */}
      <div className="max-w-7xl mx-auto px-4 py-4 animate-fadeIn">
        <BannerAd position="main_hero_banner" className="rounded-2xl overflow-hidden" />
      </div>

      {/* Featured Cars - Hidden when searching */}
      {!isSearching && <FeaturedCarsCarousel />}

      {/* Hero Search Section */}
      <section ref={heroRef} className={`relative py-12 px-4 transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
        <div className="max-w-7xl mx-auto text-center">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight">
            Encontre a Peça Certa <span className="block bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">Instantaneamente</span>
          </h1>
          
          <AdvancedSearchBar onSearch={handleAdvancedSearch} />
          
          <div className="mt-4 flex justify-center gap-4 text-sm text-white/50">
            <span>✓ {parts.length}+ Peças</span>
            <span>✓ Entrega em 24h</span>
            <span>✓ Garantia de Qualidade</span>
          </div>
        </div>
      </section>

      {/* Search Results Area */}
      <section className="py-12 px-4" id="results">
        <div className="max-w-7xl mx-auto">
          <div className="flex justify-between items-center mb-8">
            <h2 className="text-2xl font-bold text-white">
              {isSearching ? `Resultados da Pesquisa (${filteredParts.length})` : "Peças em Destaque"}
            </h2>
          </div>

          {loading ? (
            <div className="text-center py-20">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
            </div>
          ) : filteredParts.length === 0 ? (
            <div className="text-center py-20 bg-white/5 rounded-2xl border border-white/10">
              <div className="text-6xl mb-4">🔍</div>
              <h3 className="text-xl font-semibold text-white mb-2">Nenhuma peça encontrada</h3>
              <p className="text-white/50">Tente ajustar os filtros acima.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {filteredParts.map((part) => (
                <Card key={part.id} className="group bg-white/5 border-white/10 hover:border-white/30 overflow-hidden hover:scale-[1.02] transition-all duration-300">
                  <div className="aspect-square overflow-hidden bg-white/5 relative">
                    <img 
                      src={part.images?.[0] || "https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?w=300&h=300&fit=crop"} 
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" 
                      alt={part.title}
                    />
                    {part.quality && (
                      <div className="absolute top-2 right-2 bg-black/60 text-white px-2 py-1 rounded text-xs backdrop-blur-sm border border-white/10">
                        {part.quality}
                      </div>
                    )}
                  </div>
                  <div className="p-4">
                    <div className="text-xs text-blue-400 mb-1">{part.car_brand} {part.car_model}</div>
                    <h3 className="text-white font-bold text-sm line-clamp-2 mb-2 h-10">{part.title}</h3>
                    <div className="flex justify-between items-center mt-2 pt-2 border-t border-white/10">
                      <span className="text-lg font-bold text-white">{formatPrice(part.price)}</span>
                      <Button onClick={() => addToCart(part)} size="sm" className="h-8 w-8 rounded-full bg-blue-600 hover:bg-blue-700 p-0 shadow-lg shadow-blue-500/30">
                        +
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Original Information Section Restored */}
      <section className="py-20 px-4 bg-white/5">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-4">Por que Escolher a BANKADA?</h2>
            <p className="text-white/50">A sua confiança é a nossa prioridade</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: "✓",
                title: "Qualidade Garantida",
                description: "Todas as peças passam por rigoroso controle de qualidade",
                gradient: "from-emerald-500 to-teal-500"
              },
              {
                icon: "⚡",
                title: "Entrega Rápida",
                description: "Entregamos em todo o país com rapidez e segurança",
                gradient: "from-blue-500 to-purple-500"
              },
              {
                icon: "🛡️",
                title: "Suporte 24/7",
                description: "Nossa equipa está sempre disponível para ajudar",
                gradient: "from-orange-500 to-pink-500"
              }
            ].map((feature, idx) => (
              <div
                key={idx}
                className="group p-8 rounded-3xl bg-white/5 backdrop-blur-sm border border-white/10 hover:border-white/30 transition-all duration-500 hover:scale-105"
              >
                <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${feature.gradient} flex items-center justify-center text-2xl text-white mb-6 group-hover:scale-110 transition-transform duration-300`}>
                  {feature.icon}
                </div>
                <h3 className="text-xl font-bold text-white mb-3">{feature.title}</h3>
                <p className="text-white/50">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="relative overflow-hidden rounded-3xl border border-white/10">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 opacity-90"></div>
            <div className="relative p-12 text-center">
              <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
                Pronto para Encontrar sua Peça?
              </h2>
              <p className="text-white/80 text-lg mb-8 max-w-xl mx-auto">
                Junte-se a milhares de clientes satisfeitos e encontre as melhores peças para o seu veículo.
              </p>
              <Button 
                onClick={() => document.getElementById('results').scrollIntoView({ behavior: 'smooth' })}
                className="bg-white text-purple-600 hover:bg-white/90 font-semibold px-8 py-6 rounded-xl text-lg transition-all duration-300 hover:scale-105 shadow-xl"
              >
                Começar a Busca Agora
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Trust & Safety Information */}
      <section className="bg-slate-900 border-t border-white/10 py-12 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-blue-500/10 flex items-center justify-center text-2xl flex-shrink-0">
                💎
              </div>
              <div>
                <h4 className="text-white font-bold mb-1">Qualidade Garantida</h4>
                <p className="text-white/50 text-sm">
                  Todas as peças passam por rigoroso controle de qualidade. Trabalhamos apenas com fornecedores certificados.
                </p>
              </div>
            </div>
            
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-green-500/10 flex items-center justify-center text-2xl flex-shrink-0">
                🔒
              </div>
              <div>
                <h4 className="text-white font-bold mb-1">Pagamento 100% Seguro</h4>
                <p className="text-white/50 text-sm">
                  Seus dados são protegidos com criptografia SSL de ponta a ponta. Transações monitoradas 24/7.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-purple-500/10 flex items-center justify-center text-2xl flex-shrink-0">
                🛡️
              </div>
              <div>
                <h4 className="text-white font-bold mb-1">Garantia e Proteção</h4>
                <p className="text-white/50 text-sm">
                  Garantia de 30 dias para todas as peças. Reembolso integral em caso de defeito ou incompatibilidade.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-orange-500/10 flex items-center justify-center text-2xl flex-shrink-0">
                🚚
              </div>
              <div>
                <h4 className="text-white font-bold mb-1">Entrega em Todo Angola</h4>
                <p className="text-white/50 text-sm">
                  Rede logística abrangente cobrindo as 18 províncias. Rastreamento em tempo real do seu pedido.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-4 border-t border-white/10 bg-slate-950">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-12">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <img 
                  src="https://customer-assets.emergentagent.com/job_motorspare-market/artifacts/4kzj2l9t_Bankada_logo.jpg" 
                  alt="BANKADA" 
                  className="h-8 w-auto rounded"
                />
                <span className="font-bold text-white">BANKADA</span>
              </div>
              <p className="text-white/50 text-sm">
                O maior marketplace de peças automóveis em Angola.
              </p>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">Links Rápidos</h4>
              <ul className="space-y-2">
                {['Início', 'Categorias', 'Sobre Nós', 'Contacto'].map((link) => (
                  <li key={link}>
                    <a href="#" className="text-white/50 hover:text-white text-sm transition-colors">{link}</a>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">Legal & Segurança</h4>
              <ul className="space-y-2">
                <li><a href="/privacy" className="text-white/50 hover:text-white text-sm transition-colors">Privacidade</a></li>
                <li><a href="/terms" className="text-white/50 hover:text-white text-sm transition-colors">Termos de Uso</a></li>
                <li><a href="/warranty" className="text-white/50 hover:text-white text-sm transition-colors">Política de Garantia</a></li>
                <li><a href="/security" className="text-white/50 hover:text-white text-sm transition-colors">Segurança</a></li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">Contacto</h4>
              <ul className="space-y-2 text-white/50 text-sm">
                <li>📍 Luanda, Angola</li>
                <li>📞 +244 923 000 000</li>
                <li>✉️ info@bankada.ao</li>
              </ul>
            </div>
          </div>

          <div className="pt-8 border-t border-white/10 text-center">
            <p className="text-white/40 text-sm">
              © 2025 BANKADA. Todos os direitos reservados.
            </p>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <BulkUploadModal isOpen={showBulkUpload} onClose={() => setShowBulkUpload(false)} token={token} />
      <PartRequestsModal open={showPartRequests} onClose={() => setShowPartRequests(false)} token={token} />
      
      {/* Garage Modal */}
      <Dialog open={showGarageModal} onOpenChange={setShowGarageModal}>
        <DialogContent className="bg-slate-900 border-white/10 text-white">
          <div className="text-center py-8">
            <div className="text-4xl mb-4">🚗</div>
            <h3 className="text-xl font-bold mb-2">Minha Garagem</h3>
            <p className="text-white/50 mb-4">Gerencie seus veículos aqui para buscas mais rápidas.</p>
            <Button onClick={() => setShowAddCar(true)} className="bg-blue-600 hover:bg-blue-700">
              + Adicionar Veículo
            </Button>
          </div>
          {/* Add Car Form could go here */}
        </DialogContent>
      </Dialog>

      {/* AI Search Modal */}
      <Dialog open={showAISearch} onOpenChange={setShowAISearch}>
        <DialogContent className="max-w-lg bg-slate-900/95 backdrop-blur-2xl border border-white/10 text-white">
          <div className="space-y-4">
            <h3 className="text-xl font-bold">🤖 Diagnóstico Inteligente</h3>
            <p className="text-white/60 text-sm">Descreva o problema do seu veículo e nossa IA irá sugerir as peças necessárias.</p>
            <textarea
              value={problemDescription}
              onChange={(e) => setProblemDescription(e.target.value)}
              placeholder="Ex: O carro está a fazer barulho quando travo..."
              className="w-full p-4 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-white/40 min-h-32 resize-none"
            />
            <Button onClick={searchWithAI} disabled={aiLoading} className="w-full bg-gradient-to-r from-blue-500 to-purple-500">
              {aiLoading ? 'Analisando...' : 'Analisar Problema'}
            </Button>
            {aiSuggestions && (
              <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                <h4 className="font-semibold mb-2">Sugestões da IA:</h4>
                <p className="text-white/70 text-sm">{aiSuggestions.diagnosis}</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Cart Modal */}
      <Dialog open={showCart} onOpenChange={setShowCart}>
        <DialogContent className="max-w-lg bg-slate-900 border border-white/10 text-white">
          <h2 className="text-xl font-bold mb-4">Carrinho ({cart.length})</h2>
          {cart.length === 0 ? (
            <p className="text-white/50 text-center py-8">Seu carrinho está vazio.</p>
          ) : (
            <div className="space-y-4">
              {cart.map((item, idx) => (
                <div key={idx} className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                  <span>{item.part_name}</span>
                  <span className="font-bold">{formatPrice(item.price)}</span>
                </div>
              ))}
              <div className="pt-4 border-t border-white/10 flex justify-between font-bold text-lg">
                <span>Total</span>
                <span>{formatPrice(cart.reduce((sum, i) => sum + i.price, 0))}</span>
              </div>
              <Button className="w-full bg-green-600 hover:bg-green-700 mt-4">Finalizar Compra</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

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
                        <div className="absolute inset-0">
                          <img src={brand.heroImage || GENERIC_CAR_IMAGE} className="w-full h-full object-cover opacity-40 group-hover:opacity-60 transition-opacity" />
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/50 to-transparent"></div>
                        </div>
                        <div className="absolute inset-0 flex flex-col items-center justify-center p-4 z-10">
                          <img src={brand.logo} className="w-12 h-12 object-contain mb-2 drop-shadow-lg" />
                          <p className="text-white font-bold text-lg drop-shadow-md">{name}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Step 2: Select Model */}
              {searchStep === 2 && (
                <div className="animate-fadeIn">
                  <h3 className="text-2xl font-bold text-center mb-2">Qual é o seu {selectedBrand}?</h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {(CAR_DATABASE.brands[selectedBrand]?.models || []).map((model) => (
                      <button
                        key={model.name}
                        onClick={() => { setSelectedModel(model.name); setSearchStep(3); }}
                        className="group relative overflow-hidden rounded-xl bg-white/5 border border-white/10 hover:border-blue-500/50 transition-all duration-300 aspect-video text-left"
                      >
                        <img src={model.image || GENERIC_CAR_IMAGE} className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent opacity-80 group-hover:opacity-60"></div>
                        <div className="absolute bottom-0 left-0 right-0 p-4">
                          <p className="text-white font-bold text-lg">{model.name}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                  <button onClick={() => setSearchStep(1)} className="mt-8 text-white/50 hover:text-white flex items-center gap-2 mx-auto">← Voltar</button>
                </div>
              )}

              {/* Step 3: Category */}
              {searchStep === 3 && (
                <div className="animate-fadeIn">
                  <h3 className="text-2xl font-bold text-center mb-2">O que você procura?</h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                    {CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        onClick={() => { setSelectedCategory(cat.id); setSearchStep(4); }}
                        className="group relative overflow-hidden rounded-xl bg-white/5 border border-white/10 hover:border-blue-500/50 transition-all duration-300 aspect-square"
                      >
                        <img src={cat.image} className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                        <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black to-transparent">
                          <p className="text-white font-bold text-sm">{cat.name}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                  <button onClick={() => setSearchStep(2)} className="mt-8 text-white/50 hover:text-white flex items-center gap-2 mx-auto">← Voltar</button>
                </div>
              )}

              {/* Step 4: Quality */}
              {searchStep === 4 && (
                <div className="animate-fadeIn max-w-2xl mx-auto">
                  <h3 className="text-2xl font-bold text-center mb-2">Preferência de Qualidade</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {QUALITIES.map((quality) => (
                      <button
                        key={quality.id}
                        onClick={() => setSelectedQuality(quality.id)}
                        className="p-6 rounded-2xl border text-left transition-all duration-300 hover:scale-105 border-white/10 bg-white/5 hover:bg-white/10"
                      >
                        <div className={`inline-block px-3 py-1 rounded-full text-xs font-bold text-white bg-gradient-to-r ${quality.color} mb-3`}>{quality.badge}</div>
                        <p className="text-white font-bold text-lg">{quality.name}</p>
                      </button>
                    ))}
                  </div>
                  <div className="mt-8 flex gap-4">
                    <Button onClick={() => setSearchStep(3)} variant="outline" className="flex-1 border-white/20 text-white hover:bg-white/10">← Voltar</Button>
                    <Button onClick={executeVisualSearch} className="flex-1 bg-gradient-to-r from-blue-500 to-purple-500 text-white font-bold">🔍 Ver Resultados</Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default BuyerMarketplace;
