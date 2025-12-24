import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { toast } from 'react-hot-toast';

const API = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

const CAR_BRANDS = [
  'Toyota', 'Honda', 'BMW', 'Mercedes-Benz', 'Nissan', 'Ford', 'Chevrolet', 
  'Hyundai', 'Kia', 'Mazda', 'Volkswagen', 'Audi', 'Peugeot', 'Renault', 'Mitsubishi'
];

const VEHICLE_TYPES = [
  { value: 'sedan', label: 'Sedan' },
  { value: 'suv', label: 'SUV' },
  { value: 'hatchback', label: 'Hatchback' },
  { value: 'truck_light', label: 'Caminhonete (Leve)' },
  { value: 'truck_medium', label: 'Caminhão (Médio)' },
  { value: 'truck_heavy', label: 'Caminhão (Pesado)' },
  { value: 'van', label: 'Van / Minivan' },
  { value: 'motorcycle', label: 'Moto' },
  { value: 'commercial', label: 'Veículo Comercial' },
  { value: 'construction', label: 'Veículo de Construção' }
];

const CONDITIONS = [
  { value: 'new', label: 'Novo' },
  { value: 'like_new', label: 'Usado - Como Novo' },
  { value: 'good', label: 'Usado - Bom Estado' },
  { value: 'fair', label: 'Usado - Estado Regular' }
];

const FUEL_TYPES = [
  { value: 'gasoline', label: 'Gasolina' },
  { value: 'diesel', label: 'Diesel' },
  { value: 'electric', label: 'Elétrico' },
  { value: 'hybrid', label: 'Híbrido' },
  { value: 'flex', label: 'Flex' }
];

const TRANSMISSIONS = [
  { value: 'manual', label: 'Manual' },
  { value: 'automatic', label: 'Automático' }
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

function CarMarketplace({ user, token }) {
  const [cars, setCars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showSellModal, setShowSellModal] = useState(false);
  const [showContactModal, setShowContactModal] = useState(false);
  const [selectedCar, setSelectedCar] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const navigate = useNavigate();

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
      toast.error('Erro ao carregar veículos');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchCars();
  }, [fetchCars]);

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

    if (uploadedImages.length < 3) {
      toast.error('Adicione pelo menos 3 imagens do veículo');
      return;
    }

    try {
      setUploading(true);
      
      // Create the car listing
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
    }).format(price) + ' Kzs';
  };

  const getConditionLabel = (value) => {
    return CONDITIONS.find(c => c.value === value)?.label || value;
  };

  const getVehicleTypeLabel = (value) => {
    return VEHICLE_TYPES.find(t => t.value === value)?.label || value;
  };

  const openCarDetail = (car) => {
    setSelectedCar(car);
    setCurrentImageIndex(0);
    setShowDetailModal(true);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <img 
                src="https://customer-assets.emergentagent.com/job_motorspare-market/artifacts/4kzj2l9t_Bankada_logo.jpg" 
                alt="BANKADA" 
                className="h-12 w-auto cursor-pointer"
                onClick={() => navigate('/')}
              />
              <div>
                <h1 className="text-xl font-bold text-gray-900">Mercado de Veículos</h1>
                <p className="text-xs text-gray-500">Compre e Venda Carros, Motos e Mais</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Button
                onClick={() => navigate('/')}
                variant="outline"
                className="text-gray-700 font-medium px-4 py-2 text-sm border-gray-300"
              >
                ← Voltar para Peças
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
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-2"
              >
                + Vender Meu Veículo
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Filters Section */}
        <Card className="p-4 mb-6 bg-white">
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
            <select
              value={filters.brand}
              onChange={(e) => handleFilterChange('brand', e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">Todas as Marcas</option>
              {CAR_BRANDS.map(brand => (
                <option key={brand} value={brand}>{brand}</option>
              ))}
            </select>

            <select
              value={filters.vehicle_type}
              onChange={(e) => handleFilterChange('vehicle_type', e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">Todos os Tipos</option>
              {VEHICLE_TYPES.map(type => (
                <option key={type.value} value={type.value}>{type.label}</option>
              ))}
            </select>

            <select
              value={filters.condition}
              onChange={(e) => handleFilterChange('condition', e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">Qualquer Condição</option>
              {CONDITIONS.map(cond => (
                <option key={cond.value} value={cond.value}>{cond.label}</option>
              ))}
            </select>

            <select
              value={filters.location}
              onChange={(e) => handleFilterChange('location', e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">Qualquer Local</option>
              {LOCATIONS.map(loc => (
                <option key={loc} value={loc}>{loc}</option>
              ))}
            </select>

            <Input
              type="number"
              placeholder="Preço Mín"
              value={filters.min_price}
              onChange={(e) => handleFilterChange('min_price', e.target.value)}
              className="text-sm"
            />

            <Input
              type="number"
              placeholder="Preço Máx"
              value={filters.max_price}
              onChange={(e) => handleFilterChange('max_price', e.target.value)}
              className="text-sm"
            />

            <select
              value={filters.sort_by}
              onChange={(e) => handleFilterChange('sort_by', e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="newest">Mais Recentes</option>
              <option value="price_low">Menor Preço</option>
              <option value="price_high">Maior Preço</option>
            </select>
          </div>

          {(filters.brand || filters.vehicle_type || filters.condition || filters.location || filters.min_price || filters.max_price) && (
            <div className="mt-3 flex items-center gap-2">
              <span className="text-sm text-gray-500">Filtros ativos:</span>
              <Button 
                onClick={clearFilters} 
                variant="ghost" 
                size="sm"
                className="text-red-600 hover:text-red-700"
              >
                Limpar Todos
              </Button>
            </div>
          )}
        </Card>

        {/* Results */}
        <div className="mb-4 flex justify-between items-center">
          <h2 className="text-2xl font-bold text-gray-900">
            {cars.length} {cars.length === 1 ? 'Veículo Encontrado' : 'Veículos Encontrados'}
          </h2>
        </div>

        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : cars.length === 0 ? (
          <Card className="p-12 text-center">
            <div className="text-6xl mb-4">🚗</div>
            <h3 className="text-xl font-semibold text-gray-800 mb-2">Nenhum veículo encontrado</h3>
            <p className="text-gray-600 mb-4">Tente ajustar os filtros ou seja o primeiro a anunciar!</p>
            <Button onClick={() => setShowSellModal(true)} className="bg-blue-600 hover:bg-blue-700">
              Anunciar Meu Veículo
            </Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {cars.map((car) => (
              <Card 
                key={car.id} 
                className="overflow-hidden hover:shadow-lg transition-all duration-200 cursor-pointer bg-white group"
                onClick={() => openCarDetail(car)}
              >
                <div className="relative">
                  <img
                    src={car.images?.[0] || 'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=400&h=300&fit=crop'}
                    alt={`${car.brand} ${car.model}`}
                    className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                  {car.negotiable && (
                    <span className="absolute top-2 left-2 bg-green-500 text-white text-xs px-2 py-1 rounded-full font-medium">
                      Negociável
                    </span>
                  )}
                  <span className="absolute top-2 right-2 bg-gray-900/70 text-white text-xs px-2 py-1 rounded-full">
                    {car.images?.length || 0} fotos
                  </span>
                </div>
                
                <div className="p-4">
                  <h3 className="font-bold text-lg text-gray-900 truncate">{car.brand} {car.model}</h3>
                  <p className="text-sm text-gray-600 mt-1">
                    {car.year} • {car.mileage?.toLocaleString() || 0} km • {getConditionLabel(car.condition)}
                  </p>
                  <p className="text-sm text-gray-500">{car.location}</p>
                  
                  <div className="mt-3 flex items-center justify-between">
                    <p className="text-xl font-bold text-blue-600">{formatPrice(car.price)}</p>
                  </div>

                  <div className="mt-3 flex gap-2">
                    <Button 
                      className="flex-1 bg-blue-600 hover:bg-blue-700 text-white text-sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        openCarDetail(car);
                      }}
                    >
                      Ver Detalhes
                    </Button>
                    <Button 
                      variant="outline"
                      className="px-3 border-gray-300"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedCar(car);
                        setShowContactModal(true);
                      }}
                    >
                      📞
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>

      {/* Car Detail Modal */}
      {showDetailModal && selectedCar && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            {/* Image Gallery */}
            <div className="relative">
              <img
                src={selectedCar.images?.[currentImageIndex] || 'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=800'}
                alt={`${selectedCar.brand} ${selectedCar.model}`}
                className="w-full h-80 object-cover"
              />
              <button
                onClick={() => setShowDetailModal(false)}
                className="absolute top-4 right-4 bg-white/90 hover:bg-white rounded-full p-2 shadow-lg"
              >
                ✕
              </button>
              
              {selectedCar.images?.length > 1 && (
                <>
                  <button
                    onClick={() => setCurrentImageIndex(prev => prev > 0 ? prev - 1 : selectedCar.images.length - 1)}
                    className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white rounded-full p-2 shadow-lg"
                  >
                    ←
                  </button>
                  <button
                    onClick={() => setCurrentImageIndex(prev => prev < selectedCar.images.length - 1 ? prev + 1 : 0)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white rounded-full p-2 shadow-lg"
                  >
                    →
                  </button>
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1">
                    {selectedCar.images.map((_, idx) => (
                      <button
                        key={idx}
                        onClick={() => setCurrentImageIndex(idx)}
                        className={`w-2 h-2 rounded-full ${idx === currentImageIndex ? 'bg-white' : 'bg-white/50'}`}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Thumbnails */}
            {selectedCar.images?.length > 1 && (
              <div className="flex gap-2 p-3 bg-gray-100 overflow-x-auto">
                {selectedCar.images.map((img, idx) => (
                  <img
                    key={idx}
                    src={img}
                    alt={`Thumbnail ${idx + 1}`}
                    className={`w-16 h-12 object-cover rounded cursor-pointer ${idx === currentImageIndex ? 'ring-2 ring-blue-600' : ''}`}
                    onClick={() => setCurrentImageIndex(idx)}
                  />
                ))}
              </div>
            )}

            {/* Details */}
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">{selectedCar.brand} {selectedCar.model}</h2>
                  <p className="text-gray-600">{selectedCar.year} • {getVehicleTypeLabel(selectedCar.vehicle_type)}</p>
                </div>
                <div className="text-right">
                  <p className="text-3xl font-bold text-blue-600">{formatPrice(selectedCar.price)}</p>
                  {selectedCar.negotiable && (
                    <span className="text-sm text-green-600 font-medium">Preço Negociável</span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-xs text-gray-500">Quilometragem</p>
                  <p className="font-semibold">{selectedCar.mileage?.toLocaleString() || 0} km</p>
                </div>
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-xs text-gray-500">Condição</p>
                  <p className="font-semibold">{getConditionLabel(selectedCar.condition)}</p>
                </div>
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-xs text-gray-500">Combustível</p>
                  <p className="font-semibold">{FUEL_TYPES.find(f => f.value === selectedCar.fuel_type)?.label || selectedCar.fuel_type}</p>
                </div>
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-xs text-gray-500">Câmbio</p>
                  <p className="font-semibold">{TRANSMISSIONS.find(t => t.value === selectedCar.transmission)?.label || selectedCar.transmission}</p>
                </div>
              </div>

              {selectedCar.description && (
                <div className="mb-6">
                  <h3 className="font-semibold text-gray-900 mb-2">Descrição</h3>
                  <p className="text-gray-700 whitespace-pre-line">{selectedCar.description}</p>
                </div>
              )}

              {selectedCar.features?.length > 0 && (
                <div className="mb-6">
                  <h3 className="font-semibold text-gray-900 mb-2">Características</h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedCar.features.map((feature, idx) => (
                      <span key={idx} className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-sm">
                        {feature}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-gray-50 p-4 rounded-lg mb-6">
                <h3 className="font-semibold text-gray-900 mb-2">Localização</h3>
                <p className="text-gray-700">{selectedCar.location}</p>
              </div>

              <div className="flex gap-3">
                <Button
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3"
                  onClick={() => {
                    setShowDetailModal(false);
                    setShowContactModal(true);
                  }}
                >
                  📞 Contactar Vendedor
                </Button>
                <Button
                  variant="outline"
                  className="px-6"
                  onClick={() => {
                    if (navigator.share) {
                      navigator.share({
                        title: `${selectedCar.brand} ${selectedCar.model}`,
                        text: `Veja este ${selectedCar.brand} ${selectedCar.model} à venda no BANKADA`,
                        url: window.location.href
                      });
                    } else {
                      navigator.clipboard.writeText(window.location.href);
                      toast.success('Link copiado!');
                    }
                  }}
                >
                  Compartilhar
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Contact Seller Modal */}
      {showContactModal && selectedCar && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-md p-6 bg-white">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold">Contactar Vendedor</h3>
              <button onClick={() => setShowContactModal(false)} className="text-gray-500 hover:text-gray-700">✕</button>
            </div>

            <div className="bg-gray-50 p-4 rounded-lg mb-4">
              <p className="font-semibold">{selectedCar.brand} {selectedCar.model}</p>
              <p className="text-blue-600 font-bold">{formatPrice(selectedCar.price)}</p>
            </div>

            <div className="space-y-4">
              <a
                href={`tel:${selectedCar.contact_phone}`}
                className="flex items-center justify-center gap-2 w-full bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg font-semibold"
              >
                📞 Ligar: {selectedCar.contact_phone}
              </a>
              
              <a
                href={`https://wa.me/244${selectedCar.contact_phone?.replace(/\D/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 w-full bg-green-500 hover:bg-green-600 text-white py-3 rounded-lg font-semibold"
              >
                💬 WhatsApp
              </a>

              {selectedCar.contact_email && (
                <a
                  href={`mailto:${selectedCar.contact_email}?subject=Interesse no ${selectedCar.brand} ${selectedCar.model}`}
                  className="flex items-center justify-center gap-2 w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-semibold"
                >
                  ✉️ Enviar Email
                </a>
              )}
            </div>

            <p className="text-xs text-gray-500 text-center mt-4">
              Mencione que viu o anúncio no BANKADA
            </p>
          </Card>
        </div>
      )}

      {/* Sell Car Modal - Multi-Step */}
      {showSellModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <Card className="w-full max-w-2xl bg-white max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Vender Meu Veículo</h2>
                <button 
                  onClick={() => { setShowSellModal(false); resetSellForm(); }} 
                  className="text-gray-500 hover:text-gray-700 text-xl"
                >
                  ✕
                </button>
              </div>

              {/* Progress Steps */}
              <div className="flex items-center justify-center mb-8">
                {[1, 2, 3].map((step) => (
                  <div key={step} className="flex items-center">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-semibold text-sm ${
                      sellStep >= step ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-600'
                    }`}>
                      {step}
                    </div>
                    {step < 3 && (
                      <div className={`w-20 h-1 ${sellStep > step ? 'bg-blue-600' : 'bg-gray-200'}`}></div>
                    )}
                  </div>
                ))}
              </div>

              {/* Step 1: Basic Info */}
              {sellStep === 1 && (
                <div className="space-y-4">
                  <h3 className="font-semibold text-lg mb-4">Informações do Veículo</h3>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Marca *</label>
                      <select
                        value={sellForm.brand}
                        onChange={(e) => setSellForm(prev => ({ ...prev, brand: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                        required
                      >
                        <option value="">Selecione</option>
                        {CAR_BRANDS.map(brand => (
                          <option key={brand} value={brand}>{brand}</option>
                        ))}
                      </select>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Modelo *</label>
                      <Input
                        value={sellForm.model}
                        onChange={(e) => setSellForm(prev => ({ ...prev, model: e.target.value }))}
                        placeholder="Ex: Corolla, Civic"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Ano *</label>
                      <Input
                        type="number"
                        value={sellForm.year}
                        onChange={(e) => setSellForm(prev => ({ ...prev, year: parseInt(e.target.value) }))}
                        min={1990}
                        max={new Date().getFullYear() + 1}
                        required
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de Veículo *</label>
                      <select
                        value={sellForm.vehicle_type}
                        onChange={(e) => setSellForm(prev => ({ ...prev, vehicle_type: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      >
                        {VEHICLE_TYPES.map(type => (
                          <option key={type.value} value={type.value}>{type.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Quilometragem (km) *</label>
                      <Input
                        type="number"
                        value={sellForm.mileage}
                        onChange={(e) => setSellForm(prev => ({ ...prev, mileage: e.target.value }))}
                        placeholder="0"
                        required
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Condição *</label>
                      <select
                        value={sellForm.condition}
                        onChange={(e) => setSellForm(prev => ({ ...prev, condition: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      >
                        {CONDITIONS.map(cond => (
                          <option key={cond.value} value={cond.value}>{cond.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Combustível</label>
                      <select
                        value={sellForm.fuel_type}
                        onChange={(e) => setSellForm(prev => ({ ...prev, fuel_type: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      >
                        {FUEL_TYPES.map(fuel => (
                          <option key={fuel.value} value={fuel.value}>{fuel.label}</option>
                        ))}
                      </select>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Câmbio</label>
                      <select
                        value={sellForm.transmission}
                        onChange={(e) => setSellForm(prev => ({ ...prev, transmission: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      >
                        {TRANSMISSIONS.map(trans => (
                          <option key={trans.value} value={trans.value}>{trans.label}</option>
                        ))}
                      </select>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Cor</label>
                      <Input
                        value={sellForm.color}
                        onChange={(e) => setSellForm(prev => ({ ...prev, color: e.target.value }))}
                        placeholder="Ex: Preto"
                      />
                    </div>
                  </div>

                  <Button
                    onClick={() => {
                      if (!sellForm.brand || !sellForm.model || !sellForm.mileage) {
                        toast.error('Preencha todos os campos obrigatórios');
                        return;
                      }
                      setSellStep(2);
                    }}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 mt-4"
                  >
                    Continuar →
                  </Button>
                </div>
              )}

              {/* Step 2: Price, Location & Features */}
              {sellStep === 2 && (
                <div className="space-y-4">
                  <h3 className="font-semibold text-lg mb-4">Preço e Detalhes</h3>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Preço (Kzs) *</label>
                      <Input
                        type="number"
                        value={sellForm.price}
                        onChange={(e) => setSellForm(prev => ({ ...prev, price: e.target.value }))}
                        placeholder="0"
                        required
                      />
                    </div>
                    
                    <div className="flex items-center mt-6">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={sellForm.negotiable}
                          onChange={(e) => setSellForm(prev => ({ ...prev, negotiable: e.target.checked }))}
                          className="w-5 h-5 rounded border-gray-300"
                        />
                        <span className="text-sm font-medium text-gray-700">Preço Negociável</span>
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Localização *</label>
                    <select
                      value={sellForm.location}
                      onChange={(e) => setSellForm(prev => ({ ...prev, location: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    >
                      <option value="">Selecione a Cidade</option>
                      {LOCATIONS.map(loc => (
                        <option key={loc} value={loc}>{loc}</option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Telefone *</label>
                      <Input
                        value={sellForm.contact_phone}
                        onChange={(e) => setSellForm(prev => ({ ...prev, contact_phone: e.target.value }))}
                        placeholder="923 XXX XXX"
                        required
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Email (opcional)</label>
                      <Input
                        type="email"
                        value={sellForm.contact_email}
                        onChange={(e) => setSellForm(prev => ({ ...prev, contact_email: e.target.value }))}
                        placeholder="email@exemplo.com"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Características</label>
                    <div className="flex flex-wrap gap-2">
                      {FEATURES_LIST.map(feature => (
                        <button
                          key={feature}
                          type="button"
                          onClick={() => toggleFeature(feature)}
                          className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
                            sellForm.features.includes(feature)
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-white text-gray-700 border-gray-300 hover:border-blue-400'
                          }`}
                        >
                          {feature}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Descrição</label>
                    <textarea
                      value={sellForm.description}
                      onChange={(e) => setSellForm(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="Descreva o estado do veículo, histórico de manutenção, etc."
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg resize-none"
                    />
                  </div>

                  <div className="flex gap-3 mt-4">
                    <Button
                      onClick={() => setSellStep(1)}
                      variant="outline"
                      className="flex-1"
                    >
                      ← Voltar
                    </Button>
                    <Button
                      onClick={() => {
                        if (!sellForm.price || !sellForm.location || !sellForm.contact_phone) {
                          toast.error('Preencha todos os campos obrigatórios');
                          return;
                        }
                        setSellStep(3);
                      }}
                      className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      Continuar →
                    </Button>
                  </div>
                </div>
              )}

              {/* Step 3: Images */}
              {sellStep === 3 && (
                <div className="space-y-4">
                  <h3 className="font-semibold text-lg mb-4">Fotos do Veículo</h3>
                  <p className="text-sm text-gray-600 mb-4">
                    Adicione pelo menos 3 fotos do seu veículo. Fotos de qualidade aumentam as chances de venda!
                  </p>
                  
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                    <input
                      type="file"
                      id="car-images"
                      multiple
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                    <label
                      htmlFor="car-images"
                      className="cursor-pointer"
                    >
                      <div className="text-4xl mb-2">📷</div>
                      <p className="text-blue-600 font-medium">Clique para adicionar fotos</p>
                      <p className="text-sm text-gray-500 mt-1">ou arraste e solte aqui</p>
                      <p className="text-xs text-gray-400 mt-2">Mínimo 3, máximo 20 fotos. Até 5MB cada.</p>
                    </label>
                  </div>

                  {uploadedImages.length > 0 && (
                    <div className="grid grid-cols-4 gap-3 mt-4">
                      {uploadedImages.map((img, idx) => (
                        <div key={idx} className="relative group">
                          <img
                            src={img}
                            alt={`Upload ${idx + 1}`}
                            className="w-full h-24 object-cover rounded-lg"
                          />
                          <button
                            onClick={() => removeImage(idx)}
                            className="absolute top-1 right-1 bg-red-500 text-white w-5 h-5 rounded-full text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            ✕
                          </button>
                          {idx === 0 && (
                            <span className="absolute bottom-1 left-1 bg-blue-600 text-white text-xs px-1 rounded">
                              Capa
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex gap-3 mt-6">
                    <Button
                      onClick={() => setSellStep(2)}
                      variant="outline"
                      className="flex-1"
                    >
                      ← Voltar
                    </Button>
                    <Button
                      onClick={handleSellSubmit}
                      disabled={uploading || uploadedImages.length < 3}
                      className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                    >
                      {uploading ? 'Publicando...' : 'Publicar Anúncio ✓'}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </Card>
        </div>
      )}

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-8 mt-12">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p className="text-gray-400 text-sm">© 2025 BANKADA. Todos os direitos reservados.</p>
          <div className="flex justify-center gap-6 mt-3">
            <button onClick={() => navigate('/privacy')} className="text-gray-400 hover:text-white text-sm">
              Política de Privacidade
            </button>
            <button onClick={() => navigate('/terms')} className="text-gray-400 hover:text-white text-sm">
              Termos de Serviço
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default CarMarketplace;
