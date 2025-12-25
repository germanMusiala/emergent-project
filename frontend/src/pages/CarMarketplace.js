import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { toast } from 'sonner';
import AdDisplay, { BannerAd, SidebarAd, InlineAd, AdSlotsContainer } from '../components/AdDisplay';

const API = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

const CAR_BRANDS = [
  { name: 'Toyota', logo: 'https://www.carlogos.org/car-logos/toyota-logo-2019-3700x1200.png' },
  { name: 'Honda', logo: 'https://www.carlogos.org/car-logos/honda-logo-1700x1150.png' },
  { name: 'BMW', logo: 'https://www.carlogos.org/car-logos/bmw-logo-2020-blue-white.png' },
  { name: 'Mercedes-Benz', logo: 'https://www.carlogos.org/car-logos/mercedes-benz-logo-2011.png' },
  { name: 'Nissan', logo: 'https://www.carlogos.org/car-logos/nissan-logo-2020-black.png' },
  { name: 'Ford', logo: 'https://www.carlogos.org/car-logos/ford-logo-2017.png' },
  { name: 'Chevrolet', logo: 'https://www.carlogos.org/car-logos/chevrolet-logo-2013.png' },
  { name: 'Hyundai', logo: 'https://www.carlogos.org/car-logos/hyundai-logo-2011.png' },
  { name: 'Kia', logo: 'https://www.carlogos.org/car-logos/kia-logo-2021.png' },
  { name: 'Volkswagen', logo: 'https://www.carlogos.org/car-logos/volkswagen-logo-2019.png' },
  { name: 'Audi', logo: 'https://www.carlogos.org/car-logos/audi-logo-2016.png' },
  { name: 'Mitsubishi', logo: 'https://www.carlogos.org/car-logos/mitsubishi-logo.png' }
];

const VEHICLE_TYPES = [
  { value: 'sedan', label: 'Sedan', icon: '🚗', image: 'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=400&h=300&fit=crop' },
  { value: 'suv', label: 'SUV', icon: '🚙', image: 'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?w=400&h=300&fit=crop' },
  { value: 'hatchback', label: 'Hatchback', icon: '🚘', image: 'https://images.unsplash.com/photo-1609521263047-f8f205293f24?w=400&h=300&fit=crop' },
  { value: 'truck_light', label: 'Pickup', icon: '🛻', image: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&h=300&fit=crop' },
  { value: 'truck_heavy', label: 'Caminhão', icon: '🚛', image: 'https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=400&h=300&fit=crop' },
  { value: 'van', label: 'Van', icon: '🚐', image: 'https://images.unsplash.com/photo-1559416523-140ddc3d238c?w=400&h=300&fit=crop' },
  { value: 'motorcycle', label: 'Moto', icon: '🏍️', image: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=400&h=300&fit=crop' },
  { value: 'commercial', label: 'Comercial', icon: '🚚', image: 'https://images.unsplash.com/photo-1586191582056-30db0d7d4c14?w=400&h=300&fit=crop' }
];

const CONDITIONS = [
  { value: 'new', label: 'Novo', color: 'from-emerald-500 to-teal-500', badge: '✨ Zero KM' },
  { value: 'like_new', label: 'Semi-Novo', color: 'from-blue-500 to-cyan-500', badge: '👌 Excelente' },
  { value: 'good', label: 'Bom Estado', color: 'from-amber-500 to-orange-500', badge: '👍 Bom' },
  { value: 'fair', label: 'Regular', color: 'from-slate-500 to-gray-500', badge: '📋 Regular' }
];

const FUEL_TYPES = [
  { value: 'gasoline', label: 'Gasolina', icon: '⛽' },
  { value: 'diesel', label: 'Diesel', icon: '🛢️' },
  { value: 'electric', label: 'Elétrico', icon: '⚡' },
  { value: 'hybrid', label: 'Híbrido', icon: '🔋' },
  { value: 'flex', label: 'Flex', icon: '🌿' }
];

const TRANSMISSIONS = [
  { value: 'manual', label: 'Manual', icon: '🔧' },
  { value: 'automatic', label: 'Automático', icon: '🅰️' }
];

const LOCATIONS = [
  'Luanda', 'Benguela', 'Huambo', 'Lubango', 'Malanje', 
  'Namibe', 'Cabinda', 'Uíge', 'Sumbe', 'Lobito'
];

const FEATURES_LIST = [
  'Ar Condicionado', 'Direção Hidráulica', 'Vidros Elétricos', 'Travas Elétricas',
  'Airbag', 'ABS', 'Câmera de Ré', 'Sensor de Estacionamento', 'GPS',
  'Bluetooth', 'USB', 'Teto Solar', 'Bancos de Couro', 'Rodas de Liga Leve'
];

// Hero car images for slideshow
const HERO_IMAGES = [
  'https://images.unsplash.com/photo-1544636331-e26879cd4d9b?w=1920&h=1080&fit=crop',
  'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1920&h=1080&fit=crop',
  'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=1920&h=1080&fit=crop',
  'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?w=1920&h=1080&fit=crop'
];

function CarMarketplace({ user, token }) {
  const [cars, setCars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showSellModal, setShowSellModal] = useState(false);
  const [showContactModal, setShowContactModal] = useState(false);
  const [selectedCar, setSelectedCar] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [heroIndex, setHeroIndex] = useState(0);
  const navigate = useNavigate();

  // Comparison feature
  const [compareList, setCompareList] = useState([]);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [comparisonData, setComparisonData] = useState(null);

  // Dealer registration
  const [showDealerModal, setShowDealerModal] = useState(false);
  const [dealerProfile, setDealerProfile] = useState(null);
  const [dealerForm, setDealerForm] = useState({
    business_name: '',
    nif: '',
    business_address: '',
    business_phone: '',
    business_email: '',
    owner_name: '',
    owner_phone: '',
    description: ''
  });

  // Quick filters
  const [activeFilter, setActiveFilter] = useState('all');
  const [showFilters, setShowFilters] = useState(false);

  // Filter states
  const [filters, setFilters] = useState({
    brand: '',
    vehicle_type: '',
    condition: '',
    location: '',
    min_price: '',
    max_price: '',
    sort_by: 'newest'
  });

  // Form states for selling
  const [sellForm, setSellForm] = useState({
    brand: '',
    model: '',
    year: new Date().getFullYear(),
    vehicle_type: 'sedan',
    mileage: '',
    condition: 'good',
    price: '',
    negotiable: true,
    fuel_type: 'gasoline',
    transmission: 'manual',
    color: '',
    features: [],
    location: '',
    contact_phone: '',
    contact_email: '',
    description: ''
  });

  const [uploadedImages, setUploadedImages] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [sellStep, setSellStep] = useState(1);

  // Animation
  const [isVisible, setIsVisible] = useState(false);

  // Hero slideshow
  useEffect(() => {
    const interval = setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % HERO_IMAGES.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    setIsVisible(true);
  }, []);

  const fetchCars = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      
      if (filters.brand) params.append('brand', filters.brand);
      if (filters.vehicle_type) params.append('vehicle_type', filters.vehicle_type);
      if (filters.condition) params.append('condition', filters.condition);
      if (filters.location) params.append('location', filters.location);
      if (filters.min_price) params.append('min_price', filters.min_price);
      if (filters.max_price) params.append('max_price', filters.max_price);
      params.append('sort_by', filters.sort_by);

      const response = await axios.get(`${API}/api/cars/search?${params.toString()}`);
      setCars(response.data);
    } catch (error) {
      console.error('Error fetching cars:', error);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  const fetchDealerProfile = useCallback(async () => {
    if (!token) return;
    try {
      const response = await axios.get(`${API}/api/dealers/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDealerProfile(response.data);
    } catch (error) {
      console.error('Error fetching dealer profile:', error);
    }
  }, [token]);

  useEffect(() => {
    fetchCars();
    fetchDealerProfile();
  }, [fetchCars, fetchDealerProfile]);

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => {
    setFilters({
      brand: '',
      vehicle_type: '',
      condition: '',
      location: '',
      min_price: '',
      max_price: '',
      sort_by: 'newest'
    });
    setActiveFilter('all');
  };

  const applyQuickFilter = (type) => {
    setActiveFilter(type);
    if (type === 'all') {
      clearFilters();
    } else if (type === 'new') {
      setFilters(prev => ({ ...prev, condition: 'new' }));
    } else if (type === 'used') {
      setFilters(prev => ({ ...prev, condition: 'good' }));
    } else if (type === 'luxury') {
      setFilters(prev => ({ ...prev, min_price: '15000000' }));
    }
  };

  // Comparison functions
  const toggleCompare = (car) => {
    if (compareList.find(c => c.id === car.id)) {
      setCompareList(prev => prev.filter(c => c.id !== car.id));
      toast.success('Removido da comparação');
    } else if (compareList.length < 3) {
      setCompareList(prev => [...prev, car]);
      toast.success('Adicionado para comparar');
    } else {
      toast.error('Máximo 3 carros para comparar');
    }
  };

  const runComparison = async () => {
    if (compareList.length < 2) {
      toast.error('Selecione pelo menos 2 carros para comparar');
      return;
    }
    
    try {
      const response = await axios.post(`${API}/api/cars/compare`, 
        compareList.map(c => c.id)
      );
      setComparisonData(response.data);
      setShowCompareModal(true);
    } catch (error) {
      toast.error('Erro ao comparar carros');
    }
  };

  // Dealer registration
  const registerDealer = async () => {
    if (!token) {
      toast.error('Faça login primeiro');
      navigate('/auth');
      return;
    }

    try {
      await axios.post(`${API}/api/dealers/register`, dealerForm, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Registro enviado para verificação!');
      setShowDealerModal(false);
      fetchDealerProfile();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao registrar');
    }
  };

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length + uploadedImages.length > 20) {
      toast.error('Máximo de 20 imagens permitido');
      return;
    }

    setUploading(true);
    const newImages = [];

    for (const file of files) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`${file.name} é muito grande. Máximo 5MB.`);
        continue;
      }

      const reader = new FileReader();
      await new Promise((resolve) => {
        reader.onload = (e) => {
          newImages.push(e.target.result);
          resolve();
        };
        reader.readAsDataURL(file);
      });
    }

    setUploadedImages(prev => [...prev, ...newImages]);
    setUploading(false);
  };

  const removeImage = (index) => {
    setUploadedImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleSellSubmit = async () => {
    if (!user || !token) {
      toast.error('Faça login para vender seu veículo');
      navigate('/auth');
      return;
    }

    if (uploadedImages.length < 5) {
      toast.error('Adicione pelo menos 5 imagens do veículo');
      return;
    }

    try {
      setUploading(true);
      
      const response = await axios.post(
        `${API}/api/cars/create`,
        sellForm,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const carId = response.data.car_id;

      // Convert base64 images to files and upload
      const formData = new FormData();
      for (let i = 0; i < uploadedImages.length; i++) {
        const base64 = uploadedImages[i];
        const blob = await fetch(base64).then(r => r.blob());
        formData.append('files', blob, `image_${i}.jpg`);
      }

      await axios.post(
        `${API}/api/cars/${carId}/upload-images`,
        formData,
        { 
          headers: { 
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data'
          } 
        }
      );

      toast.success('Veículo listado com sucesso!');
      setShowSellModal(false);
      resetSellForm();
      fetchCars();
    } catch (error) {
      console.error('Error creating listing:', error);
      toast.error(error.response?.data?.detail || 'Erro ao criar anúncio');
    } finally {
      setUploading(false);
    }
  };

  const resetSellForm = () => {
    setSellForm({
      brand: '',
      model: '',
      year: new Date().getFullYear(),
      vehicle_type: 'sedan',
      mileage: '',
      condition: 'good',
      price: '',
      negotiable: true,
      fuel_type: 'gasoline',
      transmission: 'manual',
      color: '',
      features: [],
      location: '',
      contact_phone: '',
      contact_email: '',
      description: ''
    });
    setUploadedImages([]);
    setSellStep(1);
  };

  const toggleFeature = (feature) => {
    setSellForm(prev => ({
      ...prev,
      features: prev.features.includes(feature)
        ? prev.features.filter(f => f !== feature)
        : [...prev.features, feature]
    }));
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('pt-AO', {
      style: 'decimal',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(price) + ' Kz';
  };

  const getConditionLabel = (value) => {
    return CONDITIONS.find(c => c.value === value)?.label || value;
  };

  const getConditionBadge = (value) => {
    return CONDITIONS.find(c => c.value === value)?.badge || value;
  };

  const openCarDetail = (car) => {
    setSelectedCar(car);
    setCurrentImageIndex(0);
    setShowDetailModal(true);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Animated Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 right-1/4 w-[600px] h-[600px] bg-blue-500/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-0 left-1/4 w-[500px] h-[500px] bg-purple-500/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
      </div>

      {/* Hero Section with Slideshow */}
      <section className="relative h-[70vh] min-h-[500px] overflow-hidden">
        {/* Background Images */}
        {HERO_IMAGES.map((img, idx) => (
          <div
            key={idx}
            className={`absolute inset-0 transition-opacity duration-1000 ${
              idx === heroIndex ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <img
              src={img}
              alt="Hero"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-slate-900 via-slate-900/80 to-transparent"></div>
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-slate-900/50"></div>
          </div>
        ))}

        {/* Hero Content */}
        <div className="relative z-10 h-full flex items-center">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
            <div className={`max-w-2xl transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
              <span className="inline-block px-4 py-2 rounded-full bg-white/10 backdrop-blur-sm text-white/80 text-sm font-medium mb-6 border border-white/20">
                🚗 O Maior Marketplace de Veículos de Angola
              </span>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight">
                Encontre o Carro
                <span className="block bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                  dos Seus Sonhos
                </span>
              </h1>
              <p className="text-lg sm:text-xl text-white/70 mb-8">
                Milhares de veículos novos e usados esperando por você. 
                Compre ou venda com segurança e facilidade.
              </p>

              <div className="flex flex-wrap gap-4">
                <Button
                  onClick={() => setShowFilters(true)}
                  className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white font-semibold px-8 py-6 rounded-xl text-lg shadow-lg shadow-blue-500/25 transition-all duration-300 hover:scale-105"
                >
                  🔍 Buscar Veículos
                </Button>
                <Button
                  onClick={() => {
                    if (!user) {
                      toast.error('Faça login para vender');
                      navigate('/auth');
                    } else {
                      setShowSellModal(true);
                    }
                  }}
                  variant="outline"
                  className="border-white/30 text-white hover:bg-white/10 font-semibold px-8 py-6 rounded-xl text-lg transition-all duration-300"
                >
                  💰 Vender Meu Carro
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Hero Navigation Dots */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex gap-2 z-20">
          {HERO_IMAGES.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setHeroIndex(idx)}
              className={`h-2 rounded-full transition-all duration-300 ${
                idx === heroIndex ? 'w-8 bg-white' : 'w-2 bg-white/50 hover:bg-white/70'
              }`}
            />
          ))}
        </div>

        {/* Scroll Indicator */}
        <div className="absolute bottom-8 right-8 animate-bounce z-20">
          <div className="w-8 h-12 rounded-full border-2 border-white/30 flex items-start justify-center p-2">
            <div className="w-1 h-3 bg-white/50 rounded-full animate-pulse"></div>
          </div>
        </div>
      </section>

      {/* Hero Banner Ad */}
      <div className="max-w-7xl mx-auto px-4 py-4">
        <BannerAd position="car_marketplace_hero_banner" className="rounded-2xl overflow-hidden" />
      </div>

      {/* Sticky Header */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-slate-900/80 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4 cursor-pointer" onClick={() => navigate('/')}>
              <img 
                src="https://customer-assets.emergentagent.com/job_motorspare-market/artifacts/4kzj2l9t_Bankada_logo.jpg" 
                alt="BANKADA" 
                className="h-10 w-auto rounded-lg"
              />
              <div className="hidden sm:block">
                <h1 className="text-white font-bold text-lg">Mercado de Veículos</h1>
                <p className="text-white/50 text-xs">Compre e Venda com Confiança</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Button
                onClick={() => navigate('/')}
                variant="ghost"
                className="text-white/70 hover:text-white hover:bg-white/10"
              >
                ← Peças Auto
              </Button>
              
              {user && !dealerProfile?.is_dealer && (
                <Button
                  onClick={() => setShowDealerModal(true)}
                  variant="outline"
                  className="border-blue-500/50 text-blue-400 hover:bg-blue-500/10"
                >
                  🏢 Seja Concessionário
                </Button>
              )}
              
              {dealerProfile?.is_dealer && (
                <span className="px-3 py-1.5 rounded-full bg-blue-500/20 text-blue-400 text-sm font-medium border border-blue-500/30">
                  {dealerProfile.dealer?.verification_status === 'verified' ? '✓ Concessionário Verificado' : '⏳ Verificação Pendente'}
                </span>
              )}

              <Button
                onClick={() => {
                  if (!user) {
                    toast.error('Faça login para vender');
                    navigate('/auth');
                  } else {
                    setShowSellModal(true);
                  }
                }}
                className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-semibold"
              >
                + Anunciar
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Compare Bar */}
      {compareList.length > 0 && (
        <div className="sticky top-16 z-40 bg-gradient-to-r from-blue-600 to-purple-600 shadow-lg">
          <div className="max-w-7xl mx-auto px-4 py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <span className="text-white font-medium">Comparar ({compareList.length}/3):</span>
                <div className="flex gap-2">
                  {compareList.map(car => (
                    <div key={car.id} className="flex items-center gap-2 bg-white/20 backdrop-blur-sm px-3 py-1.5 rounded-full">
                      <span className="text-white text-sm">{car.brand} {car.model}</span>
                      <button 
                        onClick={() => toggleCompare(car)}
                        className="text-white/70 hover:text-white"
                      >×</button>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={() => setCompareList([])}
                  variant="ghost"
                  size="sm"
                  className="text-white hover:bg-white/20"
                >
                  Limpar
                </Button>
                <Button
                  onClick={runComparison}
                  size="sm"
                  className="bg-white text-purple-600 hover:bg-white/90"
                  disabled={compareList.length < 2}
                >
                  Comparar Agora →
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Filters */}
      <section className="py-8 px-4 border-b border-white/10">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'all', label: 'Todos', icon: '🚗' },
                { id: 'new', label: 'Novos', icon: '✨' },
                { id: 'used', label: 'Usados', icon: '🔄' },
                { id: 'luxury', label: 'Luxo', icon: '👑' }
              ].map((filter) => (
                <button
                  key={filter.id}
                  onClick={() => applyQuickFilter(filter.id)}
                  className={`px-5 py-2.5 rounded-full font-medium transition-all duration-300 ${
                    activeFilter === filter.id
                      ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white shadow-lg shadow-blue-500/25'
                      : 'bg-white/5 text-white/70 hover:bg-white/10 hover:text-white border border-white/10'
                  }`}
                >
                  <span className="mr-2">{filter.icon}</span>
                  {filter.label}
                </button>
              ))}
            </div>

            <Button
              onClick={() => setShowFilters(true)}
              variant="outline"
              className="border-white/20 text-white hover:bg-white/10"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
              </svg>
              Filtros Avançados
            </Button>
          </div>
        </div>
      </section>

      {/* Vehicle Type Cards */}
      <section className="py-12 px-4">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-2xl font-bold text-white mb-6">Tipos de Veículos</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
            {VEHICLE_TYPES.map((type) => (
              <button
                key={type.value}
                onClick={() => handleFilterChange('vehicle_type', filters.vehicle_type === type.value ? '' : type.value)}
                className={`group relative overflow-hidden rounded-2xl aspect-square transition-all duration-300 hover:scale-105 ${
                  filters.vehicle_type === type.value ? 'ring-2 ring-blue-500' : ''
                }`}
              >
                <img
                  src={type.image}
                  alt={type.label}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>
                <div className="absolute bottom-0 left-0 right-0 p-3 text-center">
                  <span className="text-2xl mb-1 block">{type.icon}</span>
                  <span className="text-white font-medium text-sm">{type.label}</span>
                </div>
                {filters.vehicle_type === type.value && (
                  <div className="absolute top-2 right-2 w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                    <span className="text-white text-xs">✓</span>
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Inline Ad - Between Vehicle Types and Results */}
      <InlineAd position="car_marketplace_inline" className="max-w-5xl mx-auto" />

      {/* Results Section with Sidebar Ads */}
      <section className="py-8 px-4">
        <div className="max-w-7xl mx-auto">
          <AdSlotsContainer 
            leftAds={["car_left_sidebar_1", "car_left_sidebar_2"]}
            rightAds={["car_right_sidebar_1", "car_right_sidebar_2"]}
          >
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-2xl font-bold text-white">
                  {cars.length} {cars.length === 1 ? 'Veículo Encontrado' : 'Veículos Encontrados'}
                </h2>
                <p className="text-white/50">Os melhores carros para você</p>
              </div>
              <select
                value={filters.sort_by}
                onChange={(e) => handleFilterChange('sort_by', e.target.value)}
                className="px-4 py-2 rounded-xl bg-white/10 border border-white/20 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="newest">Mais Recentes</option>
                <option value="price_low">Menor Preço</option>
                <option value="price_high">Maior Preço</option>
              </select>
            </div>

            {loading ? (
              <div className="flex justify-center items-center h-64">
                <div className="w-16 h-16 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin"></div>
              </div>
            ) : cars.length === 0 ? (
              <div className="text-center py-20">
                <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-white/5 flex items-center justify-center">
                  <span className="text-5xl">🚗</span>
                </div>
                <h3 className="text-2xl font-bold text-white mb-3">Nenhum veículo encontrado</h3>
                <p className="text-white/50 mb-6">Tente ajustar os filtros ou seja o primeiro a anunciar!</p>
                <Button onClick={() => setShowSellModal(true)} className="bg-gradient-to-r from-blue-500 to-purple-500">
                  Anunciar Meu Veículo
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {cars.map((car, idx) => (
                  <div
                    key={car.id}
                    className={`group cursor-pointer animate-fadeInUp`}
                    style={{ animationDelay: `${idx * 50}ms` }}
                  >
                    <div className={`relative overflow-hidden rounded-2xl bg-white/5 backdrop-blur-sm border border-white/10 hover:border-white/30 transition-all duration-500 hover:scale-[1.02] hover:shadow-2xl hover:shadow-blue-500/10 ${
                      compareList.find(c => c.id === car.id) ? 'ring-2 ring-blue-500' : ''
                    }`}>
                      {/* Image */}
                      <div className="relative aspect-[4/3] overflow-hidden" onClick={() => openCarDetail(car)}>
                        <img
                          src={car.images?.[0] || 'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=600&h=450&fit=crop'}
                          alt={`${car.brand} ${car.model}`}
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                          loading="lazy"
                        />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"></div>
                      
                      {/* Badges */}
                      <div className="absolute top-3 left-3 flex flex-col gap-2">
                        {car.negotiable && (
                          <span className="px-3 py-1 rounded-full bg-emerald-500/90 backdrop-blur-sm text-white text-xs font-medium">
                            💬 Negociável
                          </span>
                        )}
                        <span className="px-3 py-1 rounded-full bg-black/50 backdrop-blur-sm text-white text-xs">
                          📷 {car.images?.length || 0} fotos
                        </span>
                      </div>

                      {/* Compare Button */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleCompare(car);
                        }}
                        className={`absolute top-3 right-3 w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 ${
                          compareList.find(c => c.id === car.id)
                            ? 'bg-blue-500 text-white'
                            : 'bg-black/50 backdrop-blur-sm text-white hover:bg-blue-500'
                        }`}
                      >
                        {compareList.find(c => c.id === car.id) ? '✓' : '⚖️'}
                      </button>

                      {/* Price Tag */}
                      <div className="absolute bottom-3 left-3">
                        <span className="text-2xl font-bold text-white drop-shadow-lg">
                          {formatPrice(car.price)}
                        </span>
                      </div>
                    </div>

                    {/* Content */}
                    <div className="p-4" onClick={() => openCarDetail(car)}>
                      <h3 className="text-lg font-bold text-white mb-1 truncate">
                        {car.brand} {car.model}
                      </h3>
                      <div className="flex items-center gap-3 text-white/60 text-sm mb-3">
                        <span>{car.year}</span>
                        <span>•</span>
                        <span>{(car.mileage || 0).toLocaleString()} km</span>
                        <span>•</span>
                        <span>{car.location}</span>
                      </div>

                      {/* Features Pills */}
                      <div className="flex flex-wrap gap-1.5 mb-4">
                        <span className="px-2 py-1 rounded-full bg-white/10 text-white/70 text-xs">
                          {FUEL_TYPES.find(f => f.value === car.fuel_type)?.icon} {FUEL_TYPES.find(f => f.value === car.fuel_type)?.label}
                        </span>
                        <span className="px-2 py-1 rounded-full bg-white/10 text-white/70 text-xs">
                          {TRANSMISSIONS.find(t => t.value === car.transmission)?.icon} {TRANSMISSIONS.find(t => t.value === car.transmission)?.label}
                        </span>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex gap-2">
                        <Button
                          onClick={(e) => {
                            e.stopPropagation();
                            openCarDetail(car);
                          }}
                          className="flex-1 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white"
                        >
                          Ver Detalhes
                        </Button>
                        <Button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedCar(car);
                            setShowContactModal(true);
                          }}
                          variant="outline"
                          className="border-white/20 text-white hover:bg-white/10"
                        >
                          📞
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Bottom Banner Ad in Results Section */}
          <div className="mt-8">
            <BannerAd position="car_results_bottom" className="rounded-xl overflow-hidden" />
          </div>
        </AdSlotsContainer>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="relative overflow-hidden rounded-3xl">
            <div className="absolute inset-0">
              <img
                src="https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=1200&h=600&fit=crop"
                alt="CTA Background"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-blue-900/90 to-purple-900/90"></div>
            </div>
            
            <div className="relative p-12 text-center">
              <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
                Quer Vender seu Veículo?
              </h2>
              <p className="text-white/80 text-lg mb-8 max-w-xl mx-auto">
                Anuncie gratuitamente e alcance milhares de compradores em toda Angola.
              </p>
              <Button 
                onClick={() => setShowSellModal(true)}
                className="bg-white text-purple-600 hover:bg-white/90 font-semibold px-10 py-6 rounded-xl text-lg transition-all duration-300 hover:scale-105"
              >
                Criar Anúncio Grátis →
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-4 border-t border-white/10">
        <div className="max-w-7xl mx-auto text-center">
          <img 
            src="https://customer-assets.emergentagent.com/job_motorspare-market/artifacts/4kzj2l9t_Bankada_logo.jpg" 
            alt="BANKADA" 
            className="h-12 w-auto mx-auto rounded-lg mb-4"
          />
          <p className="text-white/40 text-sm mb-4">
            © 2025 BANKADA. Todos os direitos reservados.
          </p>
          <div className="flex justify-center gap-6">
            <a href="/privacy" className="text-white/50 hover:text-white text-sm transition-colors">Privacidade</a>
            <a href="/terms" className="text-white/50 hover:text-white text-sm transition-colors">Termos</a>
          </div>
        </div>
      </footer>

      {/* Filters Modal */}
      <Dialog open={showFilters} onOpenChange={setShowFilters}>
        <DialogContent className="max-w-2xl bg-slate-900/95 backdrop-blur-2xl border border-white/10 text-white">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Filtros Avançados</DialogTitle>
          </DialogHeader>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-white/70 text-sm mb-2 block">Marca</label>
              <select
                value={filters.brand}
                onChange={(e) => handleFilterChange('brand', e.target.value)}
                className="w-full p-3 rounded-xl bg-white/10 border border-white/20 text-white"
              >
                <option value="">Todas</option>
                {CAR_BRANDS.map(brand => (
                  <option key={brand.name} value={brand.name}>{brand.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-white/70 text-sm mb-2 block">Condição</label>
              <select
                value={filters.condition}
                onChange={(e) => handleFilterChange('condition', e.target.value)}
                className="w-full p-3 rounded-xl bg-white/10 border border-white/20 text-white"
              >
                <option value="">Todas</option>
                {CONDITIONS.map(cond => (
                  <option key={cond.value} value={cond.value}>{cond.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-white/70 text-sm mb-2 block">Localização</label>
              <select
                value={filters.location}
                onChange={(e) => handleFilterChange('location', e.target.value)}
                className="w-full p-3 rounded-xl bg-white/10 border border-white/20 text-white"
              >
                <option value="">Todas</option>
                {LOCATIONS.map(loc => (
                  <option key={loc} value={loc}>{loc}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-white/70 text-sm mb-2 block">Tipo de Veículo</label>
              <select
                value={filters.vehicle_type}
                onChange={(e) => handleFilterChange('vehicle_type', e.target.value)}
                className="w-full p-3 rounded-xl bg-white/10 border border-white/20 text-white"
              >
                <option value="">Todos</option>
                {VEHICLE_TYPES.map(type => (
                  <option key={type.value} value={type.value}>{type.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-white/70 text-sm mb-2 block">Preço Mínimo</label>
              <Input
                type="number"
                value={filters.min_price}
                onChange={(e) => handleFilterChange('min_price', e.target.value)}
                placeholder="0"
                className="bg-white/10 border-white/20 text-white"
              />
            </div>

            <div>
              <label className="text-white/70 text-sm mb-2 block">Preço Máximo</label>
              <Input
                type="number"
                value={filters.max_price}
                onChange={(e) => handleFilterChange('max_price', e.target.value)}
                placeholder="Sem limite"
                className="bg-white/10 border-white/20 text-white"
              />
            </div>
          </div>

          <div className="flex gap-3 mt-6">
            <Button onClick={clearFilters} variant="outline" className="flex-1 border-white/20 text-white">
              Limpar Filtros
            </Button>
            <Button 
              onClick={() => {
                fetchCars();
                setShowFilters(false);
              }} 
              className="flex-1 bg-gradient-to-r from-blue-500 to-purple-500"
            >
              Aplicar Filtros
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Car Detail Modal */}
      {showDetailModal && selectedCar && (
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-slate-900 rounded-2xl max-w-5xl w-full max-h-[95vh] overflow-y-auto border border-white/10">
            {/* Image Gallery */}
            <div className="relative aspect-video">
              <img
                src={selectedCar.images?.[currentImageIndex] || 'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=1200'}
                alt={`${selectedCar.brand} ${selectedCar.model}`}
                className="w-full h-full object-cover"
              />
              <button
                onClick={() => setShowDetailModal(false)}
                className="absolute top-4 right-4 w-10 h-10 rounded-full bg-black/50 backdrop-blur-sm text-white flex items-center justify-center hover:bg-black/70 transition-colors"
              >
                ✕
              </button>
              
              {selectedCar.images?.length > 1 && (
                <>
                  <button
                    onClick={() => setCurrentImageIndex(prev => prev > 0 ? prev - 1 : selectedCar.images.length - 1)}
                    className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-black/50 backdrop-blur-sm text-white flex items-center justify-center hover:bg-black/70 transition-colors text-xl"
                  >
                    ←
                  </button>
                  <button
                    onClick={() => setCurrentImageIndex(prev => prev < selectedCar.images.length - 1 ? prev + 1 : 0)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-black/50 backdrop-blur-sm text-white flex items-center justify-center hover:bg-black/70 transition-colors text-xl"
                  >
                    →
                  </button>
                </>
              )}

              {/* Price Badge */}
              <div className="absolute bottom-4 left-4">
                <span className="px-6 py-3 rounded-xl bg-gradient-to-r from-blue-500 to-purple-500 text-white text-2xl font-bold shadow-lg">
                  {formatPrice(selectedCar.price)}
                </span>
              </div>
            </div>

            {/* Thumbnails */}
            {selectedCar.images?.length > 1 && (
              <div className="flex gap-2 p-4 bg-black/30 overflow-x-auto">
                {selectedCar.images.map((img, idx) => (
                  <img
                    key={idx}
                    src={img}
                    alt={`Thumbnail ${idx + 1}`}
                    className={`w-20 h-14 object-cover rounded-lg cursor-pointer transition-all ${
                      idx === currentImageIndex ? 'ring-2 ring-blue-500 scale-105' : 'opacity-60 hover:opacity-100'
                    }`}
                    onClick={() => setCurrentImageIndex(idx)}
                  />
                ))}
              </div>
            )}

            {/* Details */}
            <div className="p-6">
              <div className="flex flex-wrap justify-between items-start gap-4 mb-6">
                <div>
                  <h2 className="text-3xl font-bold text-white">{selectedCar.brand} {selectedCar.model}</h2>
                  <p className="text-white/60 text-lg">{selectedCar.year} • {VEHICLE_TYPES.find(t => t.value === selectedCar.vehicle_type)?.label}</p>
                </div>
                {selectedCar.negotiable && (
                  <span className="px-4 py-2 rounded-full bg-emerald-500/20 text-emerald-400 font-medium border border-emerald-500/30">
                    💬 Preço Negociável
                  </span>
                )}
              </div>

              {/* Specs Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                {[
                  { label: 'Quilometragem', value: `${(selectedCar.mileage || 0).toLocaleString()} km`, icon: '🛣️' },
                  { label: 'Condição', value: getConditionLabel(selectedCar.condition), icon: '✨' },
                  { label: 'Combustível', value: FUEL_TYPES.find(f => f.value === selectedCar.fuel_type)?.label, icon: '⛽' },
                  { label: 'Câmbio', value: TRANSMISSIONS.find(t => t.value === selectedCar.transmission)?.label, icon: '🔧' }
                ].map((spec, idx) => (
                  <div key={idx} className="p-4 rounded-xl bg-white/5 border border-white/10">
                    <span className="text-2xl mb-2 block">{spec.icon}</span>
                    <p className="text-white/50 text-xs mb-1">{spec.label}</p>
                    <p className="text-white font-semibold">{spec.value}</p>
                  </div>
                ))}
              </div>

              {selectedCar.description && (
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-white mb-2">Descrição</h3>
                  <p className="text-white/70 whitespace-pre-line">{selectedCar.description}</p>
                </div>
              )}

              {selectedCar.features?.length > 0 && (
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-white mb-3">Características</h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedCar.features.map((feature, idx) => (
                      <span key={idx} className="px-3 py-1.5 rounded-full bg-blue-500/20 text-blue-400 text-sm border border-blue-500/30">
                        ✓ {feature}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="p-4 rounded-xl bg-white/5 border border-white/10 mb-6">
                <p className="text-white/50 text-sm mb-1">📍 Localização</p>
                <p className="text-white font-medium text-lg">{selectedCar.location}</p>
              </div>

              <div className="flex gap-3">
                <Button
                  onClick={() => {
                    setShowDetailModal(false);
                    setShowContactModal(true);
                  }}
                  className="flex-1 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white py-6 text-lg"
                >
                  📞 Contactar Vendedor
                </Button>
                <Button
                  onClick={() => toggleCompare(selectedCar)}
                  variant="outline"
                  className={`px-6 border-white/20 ${compareList.find(c => c.id === selectedCar.id) ? 'bg-blue-500/20 text-blue-400' : 'text-white'}`}
                >
                  {compareList.find(c => c.id === selectedCar.id) ? '✓ Comparando' : '⚖️ Comparar'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Contact Modal */}
      {showContactModal && selectedCar && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 rounded-2xl max-w-md w-full p-6 border border-white/10">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-white">Contactar Vendedor</h3>
              <button onClick={() => setShowContactModal(false)} className="text-white/50 hover:text-white text-xl">✕</button>
            </div>

            <div className="p-4 rounded-xl bg-white/5 border border-white/10 mb-6">
              <p className="text-white font-semibold text-lg">{selectedCar.brand} {selectedCar.model}</p>
              <p className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                {formatPrice(selectedCar.price)}
              </p>
            </div>

            <div className="space-y-3">
              <a
                href={`tel:${selectedCar.contact_phone}`}
                className="flex items-center justify-center gap-3 w-full py-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-semibold text-lg transition-all hover:scale-105"
              >
                📞 Ligar: {selectedCar.contact_phone}
              </a>
              
              <a
                href={`https://wa.me/244${selectedCar.contact_phone?.replace(/\D/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-3 w-full py-4 rounded-xl bg-gradient-to-r from-green-500 to-green-600 text-white font-semibold text-lg transition-all hover:scale-105"
              >
                💬 WhatsApp
              </a>

              {selectedCar.contact_email && (
                <a
                  href={`mailto:${selectedCar.contact_email}?subject=Interesse no ${selectedCar.brand} ${selectedCar.model}`}
                  className="flex items-center justify-center gap-3 w-full py-4 rounded-xl bg-gradient-to-r from-blue-500 to-purple-500 text-white font-semibold text-lg transition-all hover:scale-105"
                >
                  ✉️ Enviar Email
                </a>
              )}
            </div>

            <p className="text-white/40 text-xs text-center mt-4">
              Mencione que viu o anúncio no BANKADA
            </p>
          </div>
        </div>
      )}

      {/* Comparison Modal */}
      {showCompareModal && comparisonData && (
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-slate-900 rounded-2xl max-w-5xl w-full max-h-[95vh] overflow-y-auto border border-white/10">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-white">Comparação de Veículos</h2>
                <button onClick={() => setShowCompareModal(false)} className="text-white/50 hover:text-white text-xl">✕</button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="text-left p-4 text-white/50"></th>
                      {comparisonData.cars.map(car => (
                        <th key={car.id} className="p-4 text-center">
                          <img 
                            src={car.images?.[0] || 'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=300'} 
                            alt={car.brand}
                            className="w-full h-32 object-cover rounded-xl mb-3"
                          />
                          <p className="text-white font-bold">{car.brand} {car.model}</p>
                          <p className="text-blue-400 font-semibold">{formatPrice(car.price)}</p>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { key: 'year', label: 'Ano' },
                      { key: 'mileage', label: 'Quilometragem', format: (v) => `${(v || 0).toLocaleString()} km` },
                      { key: 'fuel_type', label: 'Combustível', format: (v) => FUEL_TYPES.find(f => f.value === v)?.label },
                      { key: 'transmission', label: 'Câmbio', format: (v) => TRANSMISSIONS.find(t => t.value === v)?.label },
                      { key: 'condition', label: 'Condição', format: (v) => getConditionLabel(v) }
                    ].map((row, idx) => (
                      <tr key={row.key} className={idx % 2 === 0 ? 'bg-white/5' : ''}>
                        <td className="p-4 text-white/70 font-medium">{row.label}</td>
                        {comparisonData.cars.map(car => (
                          <td key={car.id} className="p-4 text-center text-white">
                            {row.format ? row.format(car[row.key]) : car[row.key]}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Dealer Registration Modal */}
      <Dialog open={showDealerModal} onOpenChange={setShowDealerModal}>
        <DialogContent className="max-w-lg bg-slate-900/95 backdrop-blur-2xl border border-white/10 text-white">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Registro de Concessionário</DialogTitle>
          </DialogHeader>

          <p className="text-white/60 text-sm mb-4">
            Registre-se como concessionário para ter acesso a recursos exclusivos e maior visibilidade.
          </p>

          <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
            <div>
              <label className="text-white/70 text-sm mb-2 block">Nome da Empresa *</label>
              <Input
                value={dealerForm.business_name}
                onChange={(e) => setDealerForm(prev => ({ ...prev, business_name: e.target.value }))}
                placeholder="Nome da sua empresa"
                className="bg-white/10 border-white/20 text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-white/70 text-sm mb-2 block">NIF *</label>
                <Input
                  value={dealerForm.nif}
                  onChange={(e) => setDealerForm(prev => ({ ...prev, nif: e.target.value }))}
                  placeholder="9 dígitos"
                  maxLength={9}
                  className="bg-white/10 border-white/20 text-white"
                />
              </div>
              <div>
                <label className="text-white/70 text-sm mb-2 block">Telefone Comercial *</label>
                <Input
                  value={dealerForm.business_phone}
                  onChange={(e) => setDealerForm(prev => ({ ...prev, business_phone: e.target.value }))}
                  placeholder="923 XXX XXX"
                  className="bg-white/10 border-white/20 text-white"
                />
              </div>
            </div>

            <div>
              <label className="text-white/70 text-sm mb-2 block">Email Comercial *</label>
              <Input
                type="email"
                value={dealerForm.business_email}
                onChange={(e) => setDealerForm(prev => ({ ...prev, business_email: e.target.value }))}
                placeholder="empresa@exemplo.com"
                className="bg-white/10 border-white/20 text-white"
              />
            </div>

            <div>
              <label className="text-white/70 text-sm mb-2 block">Endereço Comercial *</label>
              <Input
                value={dealerForm.business_address}
                onChange={(e) => setDealerForm(prev => ({ ...prev, business_address: e.target.value }))}
                placeholder="Rua, número, cidade"
                className="bg-white/10 border-white/20 text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-white/70 text-sm mb-2 block">Nome do Proprietário *</label>
                <Input
                  value={dealerForm.owner_name}
                  onChange={(e) => setDealerForm(prev => ({ ...prev, owner_name: e.target.value }))}
                  placeholder="Nome completo"
                  className="bg-white/10 border-white/20 text-white"
                />
              </div>
              <div>
                <label className="text-white/70 text-sm mb-2 block">Telefone Proprietário *</label>
                <Input
                  value={dealerForm.owner_phone}
                  onChange={(e) => setDealerForm(prev => ({ ...prev, owner_phone: e.target.value }))}
                  placeholder="923 XXX XXX"
                  className="bg-white/10 border-white/20 text-white"
                />
              </div>
            </div>

            <div>
              <label className="text-white/70 text-sm mb-2 block">Descrição (opcional)</label>
              <textarea
                value={dealerForm.description}
                onChange={(e) => setDealerForm(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Descreva sua empresa..."
                rows={3}
                className="w-full p-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-white/40 resize-none"
              />
            </div>
          </div>

          <Button
            onClick={registerDealer}
            className="w-full bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 mt-4"
          >
            Enviar para Verificação
          </Button>
        </DialogContent>
      </Dialog>

      {/* Sell Car Modal */}
      <Dialog open={showSellModal} onOpenChange={(open) => { setShowSellModal(open); if (!open) resetSellForm(); }}>
        <DialogContent className="max-w-2xl bg-slate-900/95 backdrop-blur-2xl border border-white/10 text-white max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Vender Meu Veículo</DialogTitle>
          </DialogHeader>

          {/* Progress Steps */}
          <div className="flex items-center justify-center gap-2 mb-6">
            {[1, 2, 3].map((step) => (
              <div key={step} className="flex items-center">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold transition-all ${
                  sellStep >= step
                    ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white'
                    : 'bg-white/10 text-white/40'
                }`}>
                  {sellStep > step ? '✓' : step}
                </div>
                {step < 3 && (
                  <div className={`w-12 h-1 mx-1 rounded ${sellStep > step ? 'bg-gradient-to-r from-blue-500 to-purple-500' : 'bg-white/10'}`}></div>
                )}
              </div>
            ))}
          </div>

          {/* Step Content */}
          {sellStep === 1 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold mb-4">Informações do Veículo</h3>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-white/70 text-sm mb-2 block">Marca *</label>
                  <select
                    value={sellForm.brand}
                    onChange={(e) => setSellForm(prev => ({ ...prev, brand: e.target.value }))}
                    className="w-full p-3 rounded-xl bg-white/10 border border-white/20 text-white"
                  >
                    <option value="">Selecione</option>
                    {CAR_BRANDS.map(brand => (
                      <option key={brand.name} value={brand.name}>{brand.name}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="text-white/70 text-sm mb-2 block">Modelo *</label>
                  <Input
                    value={sellForm.model}
                    onChange={(e) => setSellForm(prev => ({ ...prev, model: e.target.value }))}
                    placeholder="Ex: Corolla"
                    className="bg-white/10 border-white/20 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="text-white/70 text-sm mb-2 block">Ano *</label>
                  <Input
                    type="number"
                    value={sellForm.year}
                    onChange={(e) => setSellForm(prev => ({ ...prev, year: parseInt(e.target.value) }))}
                    className="bg-white/10 border-white/20 text-white"
                  />
                </div>
                
                <div>
                  <label className="text-white/70 text-sm mb-2 block">Tipo *</label>
                  <select
                    value={sellForm.vehicle_type}
                    onChange={(e) => setSellForm(prev => ({ ...prev, vehicle_type: e.target.value }))}
                    className="w-full p-3 rounded-xl bg-white/10 border border-white/20 text-white"
                  >
                    {VEHICLE_TYPES.map(type => (
                      <option key={type.value} value={type.value}>{type.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-white/70 text-sm mb-2 block">Km *</label>
                  <Input
                    type="number"
                    value={sellForm.mileage}
                    onChange={(e) => setSellForm(prev => ({ ...prev, mileage: e.target.value }))}
                    placeholder="0"
                    className="bg-white/10 border-white/20 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="text-white/70 text-sm mb-2 block">Condição</label>
                  <select
                    value={sellForm.condition}
                    onChange={(e) => setSellForm(prev => ({ ...prev, condition: e.target.value }))}
                    className="w-full p-3 rounded-xl bg-white/10 border border-white/20 text-white"
                  >
                    {CONDITIONS.map(cond => (
                      <option key={cond.value} value={cond.value}>{cond.label}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="text-white/70 text-sm mb-2 block">Combustível</label>
                  <select
                    value={sellForm.fuel_type}
                    onChange={(e) => setSellForm(prev => ({ ...prev, fuel_type: e.target.value }))}
                    className="w-full p-3 rounded-xl bg-white/10 border border-white/20 text-white"
                  >
                    {FUEL_TYPES.map(fuel => (
                      <option key={fuel.value} value={fuel.value}>{fuel.label}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="text-white/70 text-sm mb-2 block">Câmbio</label>
                  <select
                    value={sellForm.transmission}
                    onChange={(e) => setSellForm(prev => ({ ...prev, transmission: e.target.value }))}
                    className="w-full p-3 rounded-xl bg-white/10 border border-white/20 text-white"
                  >
                    {TRANSMISSIONS.map(trans => (
                      <option key={trans.value} value={trans.value}>{trans.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <Button
                onClick={() => {
                  if (!sellForm.brand || !sellForm.model || !sellForm.mileage) {
                    toast.error('Preencha os campos obrigatórios');
                    return;
                  }
                  setSellStep(2);
                }}
                className="w-full bg-gradient-to-r from-blue-500 to-purple-500"
              >
                Continuar →
              </Button>
            </div>
          )}

          {sellStep === 2 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold mb-4">Preço e Detalhes</h3>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-white/70 text-sm mb-2 block">Preço (Kz) *</label>
                  <Input
                    type="number"
                    value={sellForm.price}
                    onChange={(e) => setSellForm(prev => ({ ...prev, price: e.target.value }))}
                    placeholder="0"
                    className="bg-white/10 border-white/20 text-white"
                  />
                </div>
                
                <div className="flex items-center mt-8">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sellForm.negotiable}
                      onChange={(e) => setSellForm(prev => ({ ...prev, negotiable: e.target.checked }))}
                      className="w-5 h-5 rounded"
                    />
                    <span className="text-white">Preço Negociável</span>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-white/70 text-sm mb-2 block">Localização *</label>
                  <select
                    value={sellForm.location}
                    onChange={(e) => setSellForm(prev => ({ ...prev, location: e.target.value }))}
                    className="w-full p-3 rounded-xl bg-white/10 border border-white/20 text-white"
                  >
                    <option value="">Selecione</option>
                    {LOCATIONS.map(loc => (
                      <option key={loc} value={loc}>{loc}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="text-white/70 text-sm mb-2 block">Cor</label>
                  <Input
                    value={sellForm.color}
                    onChange={(e) => setSellForm(prev => ({ ...prev, color: e.target.value }))}
                    placeholder="Ex: Preto"
                    className="bg-white/10 border-white/20 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-white/70 text-sm mb-2 block">Telefone *</label>
                  <Input
                    value={sellForm.contact_phone}
                    onChange={(e) => setSellForm(prev => ({ ...prev, contact_phone: e.target.value }))}
                    placeholder="923 XXX XXX"
                    className="bg-white/10 border-white/20 text-white"
                  />
                </div>
                
                <div>
                  <label className="text-white/70 text-sm mb-2 block">Email</label>
                  <Input
                    type="email"
                    value={sellForm.contact_email}
                    onChange={(e) => setSellForm(prev => ({ ...prev, contact_email: e.target.value }))}
                    placeholder="email@exemplo.com"
                    className="bg-white/10 border-white/20 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-white/70 text-sm mb-2 block">Características</label>
                <div className="flex flex-wrap gap-2">
                  {FEATURES_LIST.map(feature => (
                    <button
                      key={feature}
                      type="button"
                      onClick={() => toggleFeature(feature)}
                      className={`px-3 py-1.5 rounded-full text-sm transition-all ${
                        sellForm.features.includes(feature)
                          ? 'bg-blue-500 text-white'
                          : 'bg-white/10 text-white/70 hover:bg-white/20'
                      }`}
                    >
                      {feature}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-white/70 text-sm mb-2 block">Descrição</label>
                <textarea
                  value={sellForm.description}
                  onChange={(e) => setSellForm(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Descreva o veículo..."
                  rows={3}
                  className="w-full p-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-white/40 resize-none"
                />
              </div>

              <div className="flex gap-3">
                <Button onClick={() => setSellStep(1)} variant="outline" className="flex-1 border-white/20 text-white">
                  ← Voltar
                </Button>
                <Button
                  onClick={() => {
                    if (!sellForm.price || !sellForm.location || !sellForm.contact_phone) {
                      toast.error('Preencha os campos obrigatórios');
                      return;
                    }
                    setSellStep(3);
                  }}
                  className="flex-1 bg-gradient-to-r from-blue-500 to-purple-500"
                >
                  Continuar →
                </Button>
              </div>
            </div>
          )}

          {sellStep === 3 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold mb-4">Fotos do Veículo</h3>
              <p className="text-white/60 text-sm mb-4">
                Adicione <strong className="text-white">pelo menos 5 fotos</strong> do seu veículo. Mais fotos = mais chances de venda!
              </p>
              
              <div 
                className="border-2 border-dashed border-white/20 rounded-2xl p-8 text-center hover:border-blue-500/50 transition-colors cursor-pointer"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const files = Array.from(e.dataTransfer.files);
                  handleImageUpload({ target: { files } });
                }}
                onClick={() => document.getElementById('car-images').click()}
              >
                <input
                  type="file"
                  id="car-images"
                  multiple
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
                <div className="text-5xl mb-3">📷</div>
                <p className="text-blue-400 font-medium">Clique ou arraste fotos aqui</p>
                <p className="text-white/40 text-sm mt-2">Mín 5, máx 20 fotos. Até 5MB cada.</p>
              </div>

              {uploadedImages.length > 0 && (
                <div>
                  <p className="text-white/70 text-sm mb-3">
                    {uploadedImages.length} foto(s) 
                    {uploadedImages.length < 5 && <span className="text-amber-400"> (precisa de pelo menos 5)</span>}
                  </p>
                  <div className="grid grid-cols-5 gap-2">
                    {uploadedImages.map((img, idx) => (
                      <div key={idx} className="relative group aspect-square">
                        <img
                          src={img}
                          alt={`Upload ${idx + 1}`}
                          className="w-full h-full object-cover rounded-xl"
                        />
                        <button
                          onClick={() => removeImage(idx)}
                          className="absolute top-1 right-1 w-6 h-6 rounded-full bg-red-500 text-white text-xs opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                        >
                          ✕
                        </button>
                        {idx === 0 && (
                          <span className="absolute bottom-1 left-1 px-2 py-0.5 rounded bg-blue-500 text-white text-xs">
                            Capa
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-3">
                <Button onClick={() => setSellStep(2)} variant="outline" className="flex-1 border-white/20 text-white">
                  ← Voltar
                </Button>
                <Button
                  onClick={handleSellSubmit}
                  disabled={uploading || uploadedImages.length < 5}
                  className="flex-1 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600"
                >
                  {uploading ? 'Publicando...' : '✓ Publicar Anúncio'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Animation Styles */}
      <style jsx global>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fadeInUp {
          animation: fadeInUp 0.6s ease-out forwards;
        }
      `}</style>
    </div>
  );
}

export default CarMarketplace;
