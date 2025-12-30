import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import axios from "axios";
import { API, translations } from "@/App";
import BulkUploadModal from "@/components/BulkUploadModal";
import PartRequestsModal from "@/components/PartRequestsModal";
import FeaturedCarsCarousel from "@/components/FeaturedCarsCarousel";
import ProvinceHeroBanner from "@/components/ProvinceHeroBanner";
import AdDisplay, { BannerAd, SidebarAd, InlineAd, AdSlotsContainer } from "@/components/AdDisplay";
import Cinematic3DStage from "@/components/Cinematic3DStage";
import { SearchablePartsList, ANGOLA_CAR_BRANDS, ALL_BRANDS, CAR_PARTS_LIST } from "@/components/Live3DStage";

// Real car parts images for categories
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

// Expanded car brands for Angola (Passenger, Trucks, Commercial, Vans, Pickups)
const CAR_BRANDS = [
  // Popular Passenger Cars
  { name: "Toyota", logo: "🚗", type: "passenger", popular: true },
  { name: "Honda", logo: "🚗", type: "passenger", popular: true },
  { name: "Nissan", logo: "🚗", type: "passenger", popular: true },
  { name: "Hyundai", logo: "🚗", type: "passenger", popular: true },
  { name: "Kia", logo: "🚗", type: "passenger", popular: true },
  { name: "Mercedes-Benz", logo: "⭐", type: "passenger", popular: true },
  { name: "BMW", logo: "🔵", type: "passenger", popular: true },
  { name: "Audi", logo: "⚫", type: "passenger", popular: true },
  { name: "Volkswagen", logo: "🔷", type: "passenger", popular: true },
  { name: "Ford", logo: "🔵", type: "passenger", popular: true },
  { name: "Chevrolet", logo: "➕", type: "passenger", popular: true },
  { name: "Mitsubishi", logo: "💎", type: "passenger", popular: true },
  { name: "Mazda", logo: "🔴", type: "passenger", popular: false },
  { name: "Suzuki", logo: "🔵", type: "passenger", popular: false },
  { name: "Peugeot", logo: "🦁", type: "passenger", popular: true },
  { name: "Renault", logo: "💛", type: "passenger", popular: true },
  { name: "Fiat", logo: "🔴", type: "passenger", popular: false },
  { name: "Jeep", logo: "🟢", type: "passenger", popular: true },
  { name: "Land Rover", logo: "🟢", type: "passenger", popular: true },
  { name: "Lexus", logo: "🔷", type: "passenger", popular: false },
  { name: "Porsche", logo: "🔴", type: "passenger", popular: false },
  { name: "Chery", logo: "🔴", type: "passenger", popular: true },
  { name: "Geely", logo: "🔵", type: "passenger", popular: true },
  { name: "BYD", logo: "🔵", type: "passenger", popular: true },
  { name: "JAC", logo: "🔵", type: "passenger", popular: true },
  // Trucks
  { name: "Volvo Trucks", logo: "🚛", type: "truck", popular: true },
  { name: "Scania", logo: "🚛", type: "truck", popular: true },
  { name: "MAN", logo: "🚛", type: "truck", popular: true },
  { name: "DAF", logo: "🚛", type: "truck", popular: false },
  { name: "Iveco", logo: "🚛", type: "truck", popular: true },
  { name: "Hino", logo: "🚛", type: "truck", popular: true },
  { name: "Isuzu Trucks", logo: "🚛", type: "truck", popular: true },
  { name: "Mitsubishi Fuso", logo: "🚛", type: "truck", popular: true },
  { name: "Dongfeng", logo: "🚛", type: "truck", popular: true },
  { name: "FAW", logo: "🚛", type: "truck", popular: true },
  { name: "Sinotruk", logo: "🚛", type: "truck", popular: true },
  { name: "Foton", logo: "🚛", type: "truck", popular: true },
  { name: "Shacman", logo: "🚛", type: "truck", popular: false },
  // Commercial & Vans
  { name: "Mercedes Sprinter", logo: "🚐", type: "commercial", popular: true },
  { name: "Ford Transit", logo: "🚐", type: "commercial", popular: true },
  { name: "VW Transporter", logo: "🚐", type: "commercial", popular: true },
  { name: "Renault Master", logo: "🚐", type: "commercial", popular: true },
  { name: "Fiat Ducato", logo: "🚐", type: "commercial", popular: true },
  { name: "Iveco Daily", logo: "🚐", type: "commercial", popular: true },
  { name: "Toyota Hiace", logo: "🚐", type: "commercial", popular: true },
  { name: "JAC Sunray", logo: "🚐", type: "commercial", popular: true },
  { name: "Foton View", logo: "🚐", type: "commercial", popular: true },
  { name: "King Long", logo: "🚐", type: "commercial", popular: true },
  // Pickups
  { name: "Toyota Hilux", logo: "🛻", type: "pickup", popular: true },
  { name: "Ford Ranger", logo: "🛻", type: "pickup", popular: true },
  { name: "Nissan Navara", logo: "🛻", type: "pickup", popular: true },
  { name: "Mitsubishi L200", logo: "🛻", type: "pickup", popular: true },
  { name: "Isuzu D-Max", logo: "🛻", type: "pickup", popular: true },
  { name: "VW Amarok", logo: "🛻", type: "pickup", popular: true },
  { name: "Great Wall Wingle", logo: "🛻", type: "pickup", popular: true },
  { name: "JAC T6", logo: "🛻", type: "pickup", popular: true },
];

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
  const [brandTypeFilter, setBrandTypeFilter] = useState("all"); // all, passenger, truck, commercial, pickup
  
  // Live 3D Stage - show by default
  const [show3DStage, setShow3DStage] = useState(true);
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
    ? CAR_BRANDS 
    : CAR_BRANDS.filter(b => b.type === brandTypeFilter);
  
  // Timed Banner Ad visibility (shows every 2 minutes for 30 seconds)
  // Changed to always true per user request to "Show ad banner"
  const [showHeroBannerAd, setShowHeroBannerAd] = useState(true);

  /*
  // Timed Banner Ad effect - disabled for now to keep banner visible
  useEffect(() => {
    // Show ad after initial 10 second delay
    const initialDelay = setTimeout(() => {
      setShowHeroBannerAd(true);
    }, 10000);

    // Set up interval to show/hide ad every 2 minutes
    const adInterval = setInterval(() => {
      setShowHeroBannerAd(true);
      // Hide after 30 seconds
      setTimeout(() => {
        setShowHeroBannerAd(false);
      }, 30000);
    }, 120000); // 2 minutes

    return () => {
      clearTimeout(initialDelay);
      clearInterval(adInterval);
    };
  }, []);
  */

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
      {/* Animated Background Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
        <div className="absolute top-1/2 left-1/2 w-64 h-64 bg-purple-500/5 rounded-full blur-3xl animate-pulse delay-500"></div>
      </div>

      {/* Glassmorphism Header */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-white/5 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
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

            {/* Navigation */}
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

            {/* User Actions */}
            <div className="flex items-center gap-2">
              {user ? (
                <>
                  <button
                    onClick={() => setShowCart(true)}
                    className="relative p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-all duration-300"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                    {cart.length > 0 && (
                      <span className="absolute -top-1 -right-1 w-5 h-5 bg-gradient-to-r from-red-500 to-pink-500 rounded-full text-xs font-bold flex items-center justify-center animate-bounce">
                        {cart.length}
                      </span>
                    )}
                  </button>
                  <button
                    onClick={() => setShowOrders(true)}
                    className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-all duration-300"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                  </button>
                  <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold text-sm">
                      {user.name?.charAt(0) || 'U'}
                    </div>
                    <span className="text-white/80 text-sm font-medium">{user.name?.split(' ')[0]}</span>
                  </div>
                  <button
                    onClick={onLogout}
                    className="p-2.5 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-400 transition-all duration-300"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                    </svg>
                  </button>
                </>
              ) : (
                <Button
                  onClick={() => navigate('/auth')}
                  className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white font-semibold px-6 py-2 rounded-xl shadow-lg shadow-blue-500/25 transition-all duration-300 hover:scale-105"
                >
                  Entrar
                </Button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Province Hero Banner - 18 Provinces of Angola */}
      <ProvinceHeroBanner onSearch={() => setSearchStep(1)} />

      {/* Main Hero Banner Ad - Appears every 2 minutes */}
      {showHeroBannerAd && (
        <div className="max-w-7xl mx-auto px-4 py-4 animate-fadeIn">
          <div className="relative">
            <BannerAd position="main_hero_banner" className="rounded-2xl overflow-hidden" />
            {/* Close button */}
            <button 
              onClick={() => setShowHeroBannerAd(false)}
              className="absolute top-2 right-2 w-8 h-8 bg-black/50 hover:bg-black/70 rounded-full flex items-center justify-center text-white text-sm transition-colors z-10"
              title="Fechar anúncio"
            >
              ✕
            </button>
            {/* Timer indicator */}
            <div className="absolute bottom-2 right-2 px-2 py-1 bg-black/50 rounded text-white text-xs">
              Anúncio
            </div>
          </div>
        </div>
      )}

      {/* Featured Cars Carousel */}
      <FeaturedCarsCarousel />

      {/* Hero Section */}
      <section 
        ref={heroRef}
        className={`relative py-20 px-4 transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}
      >
        <div className="max-w-7xl mx-auto text-center">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight">
            Encontre Peças Auto
            <span className="block bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
              Originais e Premium
            </span>
          </h1>
          <p className="text-lg sm:text-xl text-white/60 mb-10 max-w-2xl mx-auto">
            O maior marketplace de peças automóveis em Angola. 
            Qualidade garantida, entrega rápida.
          </p>

          {/* Quick Search Bar */}
          <div className="max-w-2xl mx-auto">
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 rounded-2xl blur opacity-25 group-hover:opacity-50 transition duration-500"></div>
              <div className="relative flex items-center bg-white/10 backdrop-blur-xl rounded-2xl border border-white/20 p-2">
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Pesquisar peças, marcas, modelos..."
                  className="flex-1 bg-transparent border-0 text-white placeholder:text-white/40 text-lg focus:ring-0 focus-visible:ring-0"
                />
                <Button 
                  onClick={() => setSearchStep(1)}
                  className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white font-semibold px-8 py-6 rounded-xl transition-all duration-300 hover:scale-105"
                >
                  Buscar
                </Button>
              </div>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="flex flex-wrap justify-center gap-8 mt-12">
            {[
              { value: "50K+", label: "Peças Disponíveis" },
              { value: "1.2K+", label: "Clientes Satisfeitos" },
              { value: "24h", label: "Entrega Rápida" },
              { value: "100%", label: "Garantia de Qualidade" }
            ].map((stat, idx) => (
              <div key={idx} className="text-center">
                <div className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                  {stat.value}
                </div>
                <div className="text-white/50 text-sm mt-1">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories Section with Real Images */}
      <section className="py-16 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-4">Categorias de Peças</h2>
            <p className="text-white/50">Encontre exatamente o que precisa</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {CATEGORIES.map((category, idx) => (
              <div
                key={category.id}
                onClick={() => {
                  setSelectedCategory(category.id);
                  setSearchStep(1);
                }}
                className="group cursor-pointer"
                style={{ animationDelay: `${idx * 50}ms` }}
              >
                <div className="relative overflow-hidden rounded-2xl bg-white/5 backdrop-blur-sm border border-white/10 hover:border-white/30 transition-all duration-500 hover:scale-105 hover:shadow-2xl hover:shadow-blue-500/10">
                  {/* Image */}
                  <div className="aspect-square overflow-hidden">
                    <img
                      src={category.image}
                      alt={category.name}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                      loading="lazy"
                    />
                    {/* Gradient Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/50 to-transparent"></div>
                  </div>
                  
                  {/* Content */}
                  <div className="absolute bottom-0 left-0 right-0 p-4">
                    <h3 className="text-white font-semibold text-sm mb-1 group-hover:text-blue-400 transition-colors">
                      {category.name}
                    </h3>
                    <p className="text-white/50 text-xs line-clamp-1">
                      {category.description}
                    </p>
                  </div>

                  {/* Hover Glow */}
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-500/0 to-purple-500/0 group-hover:from-blue-500/10 group-hover:to-purple-500/10 transition-all duration-500"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Inline Ad - Between Categories and Content */}
      <InlineAd position="buyer_marketplace_inline" className="max-w-5xl mx-auto" />

      {/* Searchable Parts List */}
      <section className="py-12 px-4">
        <div className="max-w-7xl mx-auto">
          <SearchablePartsList 
            selectedCategory={selectedCategory}
            onSelectPart={(part) => {
              setSelectedCategory(part.category);
              setSearchQuery(part.name);
              setSearchStep(1);
              // Show 3D stage when user selects a part
              if (selectedBrand) {
                setShow3DStage(true);
              }
              toast.success(`Pesquisando: ${part.name}`);
            }}
          />
        </div>
      </section>

      {/* 4-Step Search Modal */}
      <Dialog open={searchStep > 0} onOpenChange={(open) => !open && resetSearch()}>
        <DialogContent className="max-w-4xl bg-slate-900/95 backdrop-blur-2xl border border-white/10 text-white p-0 overflow-hidden">
          {/* Progress Bar */}
          <div className="h-1 bg-white/10">
            <div 
              className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-500"
              style={{ width: `${(searchStep / 4) * 100}%` }}
            ></div>
          </div>

          <div className="p-8">
            {/* Step Indicators */}
            <div className="flex justify-center gap-3 mb-8">
              {[1, 2, 3, 4].map((step) => (
                <div
                  key={step}
                  className={`flex items-center justify-center w-10 h-10 rounded-full font-semibold text-sm transition-all duration-300 ${
                    searchStep >= step
                      ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white shadow-lg shadow-blue-500/30'
                      : 'bg-white/10 text-white/40'
                  }`}
                >
                  {searchStep > step ? '✓' : step}
                </div>
              ))}
            </div>

            {/* Step 1: Select Brand */}
            {searchStep === 1 && (
              <div className="animate-fadeIn">
                <h3 className="text-2xl font-bold text-center mb-2">Selecione a Marca</h3>
                <p className="text-white/50 text-center mb-4">Escolha a marca do seu veículo</p>
                
                {/* Brand Type Filter */}
                <div className="flex flex-wrap justify-center gap-2 mb-6">
                  {[
                    { id: "all", label: "Todas", icon: "🚗" },
                    { id: "passenger", label: "Passageiros", icon: "🚗" },
                    { id: "truck", label: "Camiões", icon: "🚛" },
                    { id: "commercial", label: "Comerciais/Vans", icon: "🚐" },
                    { id: "pickup", label: "Pickups", icon: "🛻" },
                  ].map((type) => (
                    <button
                      key={type.id}
                      onClick={() => setBrandTypeFilter(type.id)}
                      className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                        brandTypeFilter === type.id
                          ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white'
                          : 'bg-white/10 text-white/70 hover:bg-white/20'
                      }`}
                    >
                      {type.icon} {type.label}
                    </button>
                  ))}
                </div>
                
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3 max-h-80 overflow-y-auto pr-2 custom-scrollbar">
                  {filteredBrands.map((brand) => (
                    <button
                      key={brand.name}
                      onClick={() => {
                        setSelectedBrand(brand.name);
                        setVehicleType(brand.type === "truck" ? "truck" : brand.type === "commercial" ? "van" : brand.type === "pickup" ? "pickup" : "sedan");
                        setSearchStep(2);
                        setShow3DStage(true);
                      }}
                      className={`group p-3 rounded-xl border transition-all duration-300 hover:scale-105 ${
                        selectedBrand === brand.name
                          ? 'bg-gradient-to-br from-blue-500/20 to-purple-500/20 border-blue-500'
                          : 'bg-white/5 border-white/10 hover:border-white/30 hover:bg-white/10'
                      }`}
                    >
                      <div className="w-12 h-12 mx-auto mb-2 flex items-center justify-center bg-white/10 rounded-xl text-2xl">
                        {brand.logo}
                      </div>
                      <p className="text-white/80 text-xs font-medium text-center truncate">{brand.name}</p>
                      {brand.popular && (
                        <span className="block text-center text-[10px] text-blue-400 mt-1">Popular</span>
                      )}
                    </button>
                  ))}
                </div>
                
                <p className="text-center text-white/40 text-sm mt-4">
                  {filteredBrands.length} marcas disponíveis
                </p>
              </div>
            )}

            {/* Step 2: Select Model */}
            {searchStep === 2 && (
              <div className="animate-fadeIn">
                <h3 className="text-2xl font-bold text-center mb-2">Selecione o Modelo</h3>
                <p className="text-white/50 text-center mb-8">Modelos disponíveis para {selectedBrand}</p>
                
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-96 overflow-y-auto pr-2">
                  {(CAR_MODELS[selectedBrand] || CAR_MODELS["Outro"] || []).map((model) => (
                    <button
                      key={model}
                      onClick={() => {
                        setSelectedModel(model);
                        setSearchStep(3);
                      }}
                      className={`p-4 rounded-xl border text-left transition-all duration-300 hover:scale-105 ${
                        selectedModel === model
                          ? 'bg-gradient-to-br from-blue-500/20 to-purple-500/20 border-blue-500'
                          : 'bg-white/5 border-white/10 hover:border-white/30 hover:bg-white/10'
                      }`}
                    >
                      <p className="text-white font-medium">{model}</p>
                      <p className="text-white/40 text-xs mt-1">{selectedBrand}</p>
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => setSearchStep(1)}
                  className="mt-6 text-white/50 hover:text-white text-sm flex items-center gap-2"
                >
                  ← Voltar para marcas
                </button>
              </div>
            )}

            {/* Step 3: Select Category */}
            {searchStep === 3 && (
              <div className="animate-fadeIn">
                <h3 className="text-2xl font-bold text-center mb-2">Categoria da Peça</h3>
                <p className="text-white/50 text-center mb-8">Que tipo de peça procura?</p>
                
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-96 overflow-y-auto pr-2">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => {
                        setSelectedCategory(cat.id);
                        setSearchStep(4);
                      }}
                      className={`p-4 rounded-xl border text-left transition-all duration-300 hover:scale-105 flex items-center gap-3 ${
                        selectedCategory === cat.id
                          ? 'bg-gradient-to-br from-blue-500/20 to-purple-500/20 border-blue-500'
                          : 'bg-white/5 border-white/10 hover:border-white/30 hover:bg-white/10'
                      }`}
                    >
                      <img src={cat.image} alt={cat.name} className="w-12 h-12 rounded-lg object-cover" />
                      <div>
                        <p className="text-white font-medium text-sm">{cat.name}</p>
                        <p className="text-white/40 text-xs">{cat.description}</p>
                      </div>
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => setSearchStep(2)}
                  className="mt-6 text-white/50 hover:text-white text-sm flex items-center gap-2"
                >
                  ← Voltar para modelos
                </button>
              </div>
            )}

            {/* Step 4: Select Quality */}
            {searchStep === 4 && (
              <div className="animate-fadeIn">
                <h3 className="text-2xl font-bold text-center mb-2">Qualidade da Peça</h3>
                <p className="text-white/50 text-center mb-8">Escolha o nível de qualidade desejado</p>
                
                <div className="grid grid-cols-2 gap-4 mb-8">
                  {QUALITIES.map((quality) => (
                    <button
                      key={quality.id}
                      onClick={() => setSelectedQuality(quality.id)}
                      className={`p-6 rounded-2xl border text-left transition-all duration-300 hover:scale-105 ${
                        selectedQuality === quality.id
                          ? 'bg-gradient-to-br from-blue-500/20 to-purple-500/20 border-blue-500'
                          : 'bg-white/5 border-white/10 hover:border-white/30 hover:bg-white/10'
                      }`}
                    >
                      <div className={`inline-block px-3 py-1 rounded-full text-xs font-bold text-white bg-gradient-to-r ${quality.color} mb-3`}>
                        {quality.badge}
                      </div>
                      <p className="text-white font-semibold text-lg">{quality.name}</p>
                    </button>
                  ))}
                </div>

                {/* Search Summary */}
                <div className="p-4 rounded-xl bg-white/5 border border-white/10 mb-6">
                  <p className="text-white/50 text-sm mb-2">Sua busca:</p>
                  <div className="flex flex-wrap gap-2">
                    <span className="px-3 py-1 rounded-full bg-blue-500/20 text-blue-400 text-sm">{selectedBrand}</span>
                    <span className="px-3 py-1 rounded-full bg-purple-500/20 text-purple-400 text-sm">{selectedModel}</span>
                    <span className="px-3 py-1 rounded-full bg-pink-500/20 text-pink-400 text-sm">{CATEGORIES.find(c => c.id === selectedCategory)?.name}</span>
                    {selectedQuality && (
                      <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-sm">{QUALITIES.find(q => q.id === selectedQuality)?.name}</span>
                    )}
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => setSearchStep(3)}
                    className="flex-1 py-3 rounded-xl border border-white/20 text-white/70 hover:bg-white/10 transition-all"
                  >
                    ← Voltar
                  </button>
                  <Button
                    onClick={() => {
                      executeSearch();
                      setSearchStep(0);
                    }}
                    className="flex-1 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white font-semibold py-6 rounded-xl transition-all duration-300 hover:scale-105"
                  >
                    🔍 Buscar Peças
                  </Button>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Search Results */}
      {showSearchResults && (
        <section className="py-16 px-4">
          <div className="max-w-7xl mx-auto">
            <div className="flex justify-between items-center mb-8">
              <div>
                <h2 className="text-2xl font-bold text-white">Resultados da Busca</h2>
                <p className="text-white/50">{filteredParts.length} peças encontradas</p>
              </div>
              <Button onClick={resetSearch} variant="outline" className="border-white/20 text-white hover:bg-white/10">
                Nova Busca
              </Button>
            </div>

            {filteredParts.length === 0 ? (
              <div className="text-center py-20">
                <div className="text-6xl mb-4">🔍</div>
                <h3 className="text-xl font-semibold text-white mb-2">Nenhuma peça encontrada</h3>
                <p className="text-white/50">Tente ajustar os filtros ou fazer uma nova busca</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {filteredParts.map((part) => (
                  <Card key={part.id} className="group bg-white/5 backdrop-blur-sm border-white/10 hover:border-white/30 overflow-hidden transition-all duration-500 hover:scale-105 hover:shadow-2xl hover:shadow-blue-500/10">
                    <div className="aspect-square overflow-hidden bg-white/5">
                      {part.images?.[0] ? (
                        <img src={part.images[0]} alt={part.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-white/20 text-4xl">📦</div>
                      )}
                    </div>
                    <div className="p-4">
                      <p className="text-white font-medium text-sm line-clamp-2 mb-2">{part.name}</p>
                      <p className="text-white/50 text-xs mb-3">{part.category}</p>
                      <div className="flex items-center justify-between">
                        <span className="text-lg font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                          {formatPrice(part.price)}
                        </span>
                        <Button 
                          onClick={() => addToCart(part)}
                          size="sm"
                          className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white"
                        >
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
      )}

      {/* Featured Parts with Sidebar Ads */}
      {!showSearchResults && parts.length > 0 && (
        <section className="py-16 px-4">
          <div className="max-w-7xl mx-auto">
            <AdSlotsContainer 
              leftAds={["buyer_left_sidebar_1", "buyer_left_sidebar_2"]}
              rightAds={["buyer_right_sidebar_1", "buyer_right_sidebar_2"]}
            >
              <div className="flex justify-between items-center mb-8">
                <div>
                  <h2 className="text-2xl font-bold text-white">Peças em Destaque</h2>
                  <p className="text-white/50">Produtos mais procurados</p>
                </div>
                <Button onClick={() => setSearchStep(1)} variant="outline" className="border-white/20 text-white hover:bg-white/10">
                  Ver Todas
                </Button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {parts.slice(0, 12).map((part) => (
                  <Card key={part.id} className="group bg-white/5 backdrop-blur-sm border-white/10 hover:border-white/30 overflow-hidden transition-all duration-500 hover:scale-105 hover:shadow-2xl hover:shadow-blue-500/10">
                    <div className="aspect-square overflow-hidden bg-white/5">
                      {part.images?.[0] ? (
                        <img src={part.images[0]} alt={part.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" loading="lazy" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-white/20 text-4xl">📦</div>
                      )}
                    </div>
                    <div className="p-4">
                      <p className="text-white font-medium text-sm line-clamp-2 mb-2">{part.name}</p>
                      <p className="text-white/50 text-xs mb-3">{part.category}</p>
                      <div className="flex items-center justify-between">
                        <span className="text-lg font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                          {formatPrice(part.price)}
                        </span>
                        <Button 
                          onClick={() => addToCart(part)}
                          size="sm"
                          className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white"
                        >
                          +
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>

              {/* Bottom Banner Ad in Featured Section */}
              <div className="mt-8">
                <BannerAd position="buyer_featured_bottom" className="rounded-xl overflow-hidden" />
              </div>
            </AdSlotsContainer>
          </div>
        </section>
      )}

      {/* Why Choose Us */}
      <section className="py-20 px-4">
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
          <div className="relative overflow-hidden rounded-3xl">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600"></div>
            <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxwYXRoIGQ9Ik0zNiAxOGMtOS45NDEgMC0xOCA4LjA1OS0xOCAxOHM4LjA1OSAxOCAxOCAxOGM5Ljk0MSAwIDE4LTguMDU5IDE4LTE4cy04LjA1OS0xOC0xOC0xOHptMCAzMmMtNy43MzIgMC0xNC02LjI2OC0xNC0xNHM2LjI2OC0xNCAxNC0xNGM3LjczMiAwIDE0IDYuMjY4IDE0IDE0cy02LjI2OCAxNC0xNCAxNHoiIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iLjA1Ii8+PC9nPjwvc3ZnPg==')] opacity-30"></div>
            
            <div className="relative p-12 text-center">
              <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
                Pronto para Encontrar sua Peça?
              </h2>
              <p className="text-white/80 text-lg mb-8 max-w-xl mx-auto">
                Junte-se a milhares de clientes satisfeitos e encontre as melhores peças para o seu veículo.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button 
                  onClick={() => setSearchStep(1)}
                  className="bg-white text-purple-600 hover:bg-white/90 font-semibold px-8 py-6 rounded-xl text-lg transition-all duration-300 hover:scale-105"
                >
                  Começar a Busca
                </Button>
                <Button 
                  onClick={() => navigate('/carros')}
                  variant="outline"
                  className="border-white/30 text-white hover:bg-white/10 font-semibold px-8 py-6 rounded-xl text-lg transition-all duration-300"
                >
                  Ver Carros à Venda
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-4 border-t border-white/10">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-12">
            <div>
              <img 
                src="https://customer-assets.emergentagent.com/job_motorspare-market/artifacts/4kzj2l9t_Bankada_logo.jpg" 
                alt="BANKADA" 
                className="h-12 w-auto rounded-lg mb-4"
              />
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
              <h4 className="text-white font-semibold mb-4">Legal</h4>
              <ul className="space-y-2">
                <li><a href="/privacy" className="text-white/50 hover:text-white text-sm transition-colors">Privacidade</a></li>
                <li><a href="/terms" className="text-white/50 hover:text-white text-sm transition-colors">Termos de Uso</a></li>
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
      {/* Cart Modal */}
      <Dialog open={showCart} onOpenChange={setShowCart}>
        <DialogContent className="max-w-lg bg-slate-900/95 backdrop-blur-2xl border border-white/10 text-white">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Carrinho ({cart.length})</DialogTitle>
          </DialogHeader>
          {cart.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-5xl mb-4">🛒</div>
              <p className="text-white/50">Seu carrinho está vazio</p>
            </div>
          ) : (
            <div className="space-y-4 max-h-96 overflow-y-auto">
              {cart.map((item) => (
                <div key={item.id} className="flex items-center gap-4 p-4 rounded-xl bg-white/5">
                  <div className="w-16 h-16 rounded-lg bg-white/10 flex items-center justify-center">📦</div>
                  <div className="flex-1">
                    <p className="text-white font-medium">{item.part_name}</p>
                    <p className="text-white/50 text-sm">{formatPrice(item.price)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Orders Modal */}
      <Dialog open={showOrders} onOpenChange={setShowOrders}>
        <DialogContent className="max-w-lg bg-slate-900/95 backdrop-blur-2xl border border-white/10 text-white">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Meus Pedidos</DialogTitle>
          </DialogHeader>
          {orders.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-5xl mb-4">📋</div>
              <p className="text-white/50">Nenhum pedido realizado</p>
            </div>
          ) : (
            <div className="space-y-4 max-h-96 overflow-y-auto">
              {orders.map((order) => (
                <div key={order.id} className="p-4 rounded-xl bg-white/5">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-white font-medium">#{order.id.slice(0, 8)}</span>
                    <span className="px-3 py-1 rounded-full bg-blue-500/20 text-blue-400 text-xs">{order.status}</span>
                  </div>
                  <p className="text-white/50 text-sm">{formatPrice(order.total_price)}</p>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Garage Modal */}
      <Dialog open={showGarageModal} onOpenChange={setShowGarageModal}>
        <DialogContent className="max-w-lg bg-slate-900/95 backdrop-blur-2xl border border-white/10 text-white">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Minha Garagem</DialogTitle>
          </DialogHeader>
          
          {myGarage.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-5xl mb-4">🚗</div>
              <p className="text-white/50 mb-4">Nenhum veículo na garagem</p>
              <Button onClick={() => setShowAddCar(true)} className="bg-gradient-to-r from-blue-500 to-purple-500">
                + Adicionar Veículo
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {myGarage.map((car) => (
                <div key={car.id} className="p-4 rounded-xl bg-white/5 flex items-center gap-4">
                  <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-blue-500/20 to-purple-500/20 flex items-center justify-center text-2xl">🚗</div>
                  <div>
                    <p className="text-white font-medium">{car.car_name} {car.car_model}</p>
                    <p className="text-white/50 text-sm">{car.car_year}</p>
                  </div>
                </div>
              ))}
              <Button onClick={() => setShowAddCar(true)} variant="outline" className="w-full border-white/20 text-white">
                + Adicionar Outro
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Add Car Modal */}
      <Dialog open={showAddCar} onOpenChange={setShowAddCar}>
        <DialogContent className="max-w-md bg-slate-900/95 backdrop-blur-2xl border border-white/10 text-white">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Adicionar Veículo</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-white/70 text-sm mb-2 block">Marca</label>
              <select
                value={carForm.car_name}
                onChange={(e) => setCarForm({ ...carForm, car_name: e.target.value })}
                className="w-full p-3 rounded-xl bg-white/10 border border-white/20 text-white"
              >
                <option value="">Selecione</option>
                {CAR_BRANDS.map((brand) => (
                  <option key={brand.name} value={brand.name}>{brand.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-white/70 text-sm mb-2 block">Modelo</label>
              <select
                value={carForm.car_model}
                onChange={(e) => setCarForm({ ...carForm, car_model: e.target.value })}
                className="w-full p-3 rounded-xl bg-white/10 border border-white/20 text-white"
              >
                <option value="">Selecione</option>
                {(CAR_MODELS[carForm.car_name] || []).map((model) => (
                  <option key={model} value={model}>{model}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-white/70 text-sm mb-2 block">Ano</label>
              <Input
                value={carForm.car_year}
                onChange={(e) => setCarForm({ ...carForm, car_year: e.target.value })}
                placeholder="Ex: 2020"
                className="bg-white/10 border-white/20 text-white"
              />
            </div>
            <Button onClick={addCarToGarage} className="w-full bg-gradient-to-r from-blue-500 to-purple-500">
              Adicionar
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* AI Search Modal */}
      <Dialog open={showAISearch} onOpenChange={setShowAISearch}>
        <DialogContent className="max-w-lg bg-slate-900/95 backdrop-blur-2xl border border-white/10 text-white">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">🤖 Diagnóstico Inteligente</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-white/60 text-sm">Descreva o problema do seu veículo e nossa IA irá sugerir as peças necessárias.</p>
            <textarea
              value={problemDescription}
              onChange={(e) => setProblemDescription(e.target.value)}
              placeholder="Ex: O carro está a fazer barulho quando travo..."
              className="w-full p-4 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-white/40 min-h-32 resize-none"
            />
            <Button 
              onClick={searchWithAI} 
              disabled={aiLoading}
              className="w-full bg-gradient-to-r from-blue-500 to-purple-500"
            >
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

      {/* Part Requests Modal */}
      <PartRequestsModal
        open={showPartRequests}
        onClose={() => setShowPartRequests(false)}
        token={token}
      />

      {/* Bulk Upload Modal */}
      <BulkUploadModal
        open={showBulkUpload}
        onClose={() => setShowBulkUpload(false)}
        token={token}
      />

      {/* Cinematic 3D Stage - Persistent car visualization */}
      {show3DStage && (
        <Cinematic3DStage
          selectedBrand={selectedBrand || "Toyota"}
          selectedModel={selectedModel || "Selecione Modelo"}
          selectedCategory={selectedCategory}
          vehicleType={vehicleType}
          onClose={() => setShow3DStage(false)}
          onCategorySelect={(cat) => {
            setSelectedCategory(cat);
            toast.success(`Categoria: ${cat}`);
          }}
        />
      )}

      {/* 3D Stage Toggle Button - Always visible */}
      {!show3DStage && (
        <button
          onClick={() => setShow3DStage(true)}
          className="fixed bottom-4 right-4 z-40 px-4 py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-xl shadow-lg shadow-blue-500/25 flex items-center gap-2 transition-all hover:scale-105"
        >
          <span className="text-xl">🚗</span>
          <span className="font-medium">Vista 3D</span>
        </button>
      )}

      {/* Custom Styles */}
      <style jsx global>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.5s ease-out forwards;
        }
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(255,255,255,0.05);
          border-radius: 3px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255,255,255,0.2);
          border-radius: 3px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255,255,255,0.3);
        }
      `}</style>
    </div>
  );
};

export default BuyerMarketplace;
