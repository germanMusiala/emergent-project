import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import axios from "axios";
import { API, translations } from "@/App";
import BulkUploadModal from "@/components/BulkUploadModal";
import PartRequestsModal from "@/components/PartRequestsModal";
import { TopCenterAd, BottomCenterAd, LeftTopCornerAd, LeftBottomCornerAd, CenterLeftSidebarAd, CenterRightSidebarAd, MainHeroBannerAd } from "@/components/AdDisplay";
import { useInView } from 'react-intersection-observer';

const CATEGORIES = [
  { id: "Motor", name: "Motor e Transmissão", icon: "⚙️" },
  { id: "Travagem", name: "Travagem", icon: "🛑" },
  { id: "Suspensao", name: "Suspensão e Direção", icon: "🔄" },
  { id: "Eletrico", name: "Sistema Elétrico e Iluminação", icon: "⚡" },
  { id: "Arrefecimento", name: "Arrefecimento e Aquecimento", icon: "❄️" },
  { id: "Interior", name: "Interior e Acessórios", icon: "🪑" },
  { id: "Carrocaria", name: "Carroçaria", icon: "🚗" },
  { id: "Filtros", name: "Filtros e Lubrificantes", icon: "🛢️" },
  { id: "Escape", name: "Escape", icon: "💨" },
  { id: "Rodas", name: "Rodas e Pneus", icon: "⭕" }
];

const QUALITIES = [
  { id: "Genuina", name: "Genuína", color: "emerald" },
  { id: "Primeira", name: "Primeira Linha", color: "blue" },
  { id: "Segunda", name: "Segunda Linha", color: "amber" },
  { id: "Ocasiao", name: "Ocasião", color: "slate" }
];

const CAR_BRANDS = [
  "Toyota", "Honda", "BMW", "Mercedes-Benz", "Mazda", "Nissan", "Ford", 
  "Volkswagen", "Hyundai", "Kia", "Chevrolet", "Audi", "Mitsubishi", "Outro"
];

// Car models by brand
const CAR_MODELS = {
  "Toyota": ["Corolla", "Camry", "RAV4", "Hilux", "Land Cruiser", "Yaris", "Prado", "Fortuner", "Rush", "Outro"],
  "Honda": ["Civic", "Accord", "CR-V", "HR-V", "Fit", "City", "Pilot", "Odyssey", "Outro"],
  "BMW": ["Série 1", "Série 3", "Série 5", "Série 7", "X1", "X3", "X5", "X6", "Outro"],
  "Mercedes-Benz": ["Classe A", "Classe C", "Classe E", "Classe S", "GLA", "GLC", "GLE", "G-Class", "Outro"],
  "Mazda": ["Mazda 2", "Mazda 3", "Mazda 6", "CX-3", "CX-5", "CX-9", "Outro"],
  "Nissan": ["Micra", "Sentra", "Altima", "Patrol", "X-Trail", "Qashqai", "Juke", "Outro"],
  "Ford": ["Fiesta", "Focus", "Fusion", "Mustang", "Explorer", "F-150", "Ranger", "Outro"],
  "Volkswagen": ["Golf", "Polo", "Passat", "Tiguan", "Touareg", "Jetta", "Outro"],
  "Hyundai": ["i10", "i20", "i30", "Elantra", "Tucson", "Santa Fe", "Creta", "Outro"],
  "Kia": ["Picanto", "Rio", "Cerato", "Sportage", "Sorento", "Soul", "Outro"],
  "Chevrolet": ["Spark", "Cruze", "Malibu", "Equinox", "Tahoe", "Silverado", "Outro"],
  "Audi": ["A3", "A4", "A5", "A6", "A8", "Q3", "Q5", "Q7", "Outro"],
  "Mitsubishi": ["Mirage", "Lancer", "Outlander", "Pajero", "L200", "ASX", "Outro"],
  "Outro": ["Outro"]
};

const BuyerMarketplace = ({ user, onLogout, language, toggleLanguage, token }) => {
  const [parts, setParts] = useState([]);
  const [filteredParts, setFilteredParts] = useState([]);
  const [cart, setCart] = useState([]);
  const [orders, setOrders] = useState([]);
  const [showCart, setShowCart] = useState(false);
  const [showOrders, setShowOrders] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  
  // Bulk Upload State
  const [showBulkUpload, setShowBulkUpload] = useState(false);
  
  // 2-Step Search Flow States
  const [searchStep, setSearchStep] = useState(1);
  const [selectedBrand, setSelectedBrand] = useState("");
  const [selectedModel, setSelectedModel] = useState("");
  const [selectedQuality, setSelectedQuality] = useState("");
  const [selectedSearchCategory, setSelectedSearchCategory] = useState("");
  const [show4StepSearch, setShow4StepSearch] = useState(false);
  
  // Virtual Garage states
  const [myGarage, setMyGarage] = useState([]);
  const [selectedCar, setSelectedCar] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [showAddCar, setShowAddCar] = useState(false);
  const [showGarageModal, setShowGarageModal] = useState(false);
  const [carForm, setCarForm] = useState({ car_name: "", car_model: "", car_year: "" });
  
  // AI Problem Search
  const [showAISearch, setShowAISearch] = useState(false);
  const [problemDescription, setProblemDescription] = useState("");
  const [aiSuggestions, setAiSuggestions] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  
  // Part Requests
  const [showPartRequests, setShowPartRequests] = useState(false);
  
  // Infinite Scroll States
  const [displayedParts, setDisplayedParts] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const ITEMS_PER_PAGE = 20;
  const { ref: loadMoreRef, inView } = useInView({
    threshold: 0,
  });
  
  // Voice Search
  const [isListening, setIsListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [showMicrophoneGuide, setShowMicrophoneGuide] = useState(false);
  
  // Image Gallery
  const [showImageGallery, setShowImageGallery] = useState(false);
  const [selectedPartImages, setSelectedPartImages] = useState([]);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  
  const t = translations[language];

  useEffect(() => {
    fetchGarage();
    fetchOrders();
    fetchAllParts(); // Load all parts by default
    
    // Check if voice recognition is supported
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      setVoiceSupported(true);
    }
  }, []);
  
  useEffect(() => {
    if (selectedCar && selectedCategory) {
      fetchParts();
    }
  }, [selectedCar, selectedCategory]);

  useEffect(() => {
    const filtered = parts.filter(part => 
      part.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      part.car_model.toLowerCase().includes(searchQuery.toLowerCase()) ||
      part.part_type.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFilteredParts(filtered);
    setPage(1); // Reset to page 1 when filter changes
  }, [searchQuery, parts]);

  // Infinite scroll: Load initial batch
  useEffect(() => {
    if (filteredParts.length > 0) {
      const initialBatch = filteredParts.slice(0, ITEMS_PER_PAGE);
      setDisplayedParts(initialBatch);
      setHasMore(filteredParts.length > ITEMS_PER_PAGE);
    } else {
      setDisplayedParts([]);
      setHasMore(false);
    }
  }, [filteredParts]);

  // Infinite scroll: Load more when in view
  useEffect(() => {
    if (inView && hasMore && !loading) {
      const startIndex = page * ITEMS_PER_PAGE;
      const endIndex = startIndex + ITEMS_PER_PAGE;
      const newParts = filteredParts.slice(startIndex, endIndex);
      
      if (newParts.length > 0) {
        setDisplayedParts(prev => [...prev, ...newParts]);
        setPage(prev => prev + 1);
        setHasMore(endIndex < filteredParts.length);
      } else {
        setHasMore(false);
      }
    }
  }, [inView, hasMore, page, filteredParts, loading]);

  const fetchGarage = async () => {
    try {
      const response = await axios.get(`${API}/garage/cars`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMyGarage(response.data);
    } catch (error) {
      console.error("Failed to fetch garage");
    } finally {
      setLoading(false);
    }
  };

  const fetchAllParts = async () => {
    try {
      const response = await axios.get(`${API}/car-parts?status=approved`);
      setParts(response.data);
      setFilteredParts(response.data);
    } catch (error) {
      toast.error("Erro ao buscar peças");
    }
  };

  const fetchParts = async () => {
    if (!selectedCar || !selectedCategory) return;
    try {
      const response = await axios.get(
        `${API}/car-parts?status=approved&car_model=${encodeURIComponent(selectedCar.car_model)}&category=${selectedCategory}`
      );
      setParts(response.data);
      setFilteredParts(response.data);
    } catch (error) {
      toast.error("Erro ao buscar peças");
    }
  };

  const fetchOrders = async () => {
    try {
      const response = await axios.get(`${API}/orders`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setOrders(response.data);
    } catch (error) {
      console.error("Failed to fetch orders");
    }
  };

  const addCarToGarage = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/garage/cars`, carForm, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Carro adicionado!");
      setShowAddCar(false);
      setCarForm({ car_name: "", car_model: "", car_year: "" });
      fetchGarage();
    } catch (error) {
      toast.error("Erro ao adicionar carro");
    }
  };

  const deleteCar = async (carId) => {
    try {
      await axios.delete(`${API}/garage/cars/${carId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Carro removido");
      fetchGarage();
      if (selectedCar?.id === carId) {
        setSelectedCar(null);
        setSelectedCategory(null);
        setParts([]);
      }
    } catch (error) {
      toast.error("Erro ao remover carro");
    }
  };

  const addToCart = (part) => {
    const existing = cart.find(item => item.id === part.id);
    if (existing) {
      setCart(cart.map(item => 
        item.id === part.id ? { ...item, quantity: item.quantity + 1 } : item
      ));
    } else {
      setCart([...cart, { ...part, quantity: 1 }]);
    }
    toast.success("Added to cart!");
  };

  const removeFromCart = (partId) => {
    setCart(cart.filter(item => item.id !== partId));
  };

  const updateQuantity = (partId, delta) => {
    setCart(cart.map(item => {
      if (item.id === partId) {
        const newQuantity = item.quantity + delta;
        return newQuantity > 0 ? { ...item, quantity: newQuantity } : item;
      }
      return item;
    }).filter(item => item.quantity > 0));
  };

  const handleCheckout = async () => {
    if (cart.length === 0) {
      toast.error("Cart is empty");
      return;
    }

    try {
      const items = cart.map(item => ({
        part_id: item.id,
        title: item.title,
        price: item.price,
        quantity: item.quantity,
        store_owner_id: item.store_owner_id,
        store_owner_name: item.store_owner_name
      }));

      await axios.post(`${API}/orders`, items, {
        headers: { Authorization: `Bearer ${token}` }
      });

      toast.success("Order placed successfully!");
      setCart([]);
      setShowCart(false);
      fetchData();
    } catch (error) {
      toast.error("Failed to place order");
    }
  };

  const confirmOrder = async (orderId) => {
    try {
      await axios.patch(`${API}/orders/${orderId}/confirm`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Order confirmed! Payment released to store owner.");
      fetchData();
    } catch (error) {
      toast.error("Failed to confirm order");
    }
  };

  const openImageGallery = (images, index = 0) => {
    setSelectedPartImages(images);
    setCurrentImageIndex(index);
    setShowImageGallery(true);
  };

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % selectedPartImages.length);
  };

  const prevImage = () => {
    setCurrentImageIndex((prev) => (prev - 1 + selectedPartImages.length) % selectedPartImages.length);
  };

  const startVoiceSearch = () => {
    if (!voiceSupported) {
      toast.error("Reconhecimento de voz não suportado neste navegador. Use Chrome, Safari ou Edge.");
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    
    // Set language to Portuguese for Angola
    recognition.lang = "pt-PT";
    recognition.continuous = false;
    recognition.interimResults = true; // Show interim results
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
      toast(
        <div className="flex items-center gap-3">
          <div className="animate-pulse text-3xl">🎤</div>
          <div>
            <p className="font-bold">A ouvir...</p>
            <p className="text-xs">Diga o problema do seu carro</p>
          </div>
        </div>,
        { duration: 10000 }
      );
    };

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setProblemDescription(transcript);
      
      // Only search on final result
      if (event.results[0].isFinal) {
        toast.success(
          <div>
            <p className="font-bold">✅ Ouvi:</p>
            <p className="text-sm">"{transcript}"</p>
          </div>,
          { duration: 5000 }
        );
        
        // Auto-search after voice input
        setTimeout(() => {
          const fakeEvent = { preventDefault: () => {} };
          handleAISearch(fakeEvent);
        }, 800);
      }
    };

    recognition.onerror = (event) => {
      setIsListening(false);
      let errorMsg = "Erro no reconhecimento de voz";
      
      if (event.error === 'no-speech') {
        errorMsg = "Não ouvi nada. Tente novamente.";
      } else if (event.error === 'audio-capture') {
        errorMsg = "Microfone não encontrado. Verifique as permissões.";
      } else if (event.error === 'not-allowed') {
        errorMsg = "Permissão de microfone negada. Clique para ver como ativar.";
        setShowMicrophoneGuide(true);
      }
      
      toast.error(errorMsg, { duration: 5000 });
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    try {
      recognition.start();
    } catch (error) {
      setIsListening(false);
      toast.error("Erro ao iniciar reconhecimento de voz. Tente novamente.");
    }
  };

  const handleVoiceRequest = () => {
    if (!voiceSupported) {
      toast.error("Reconhecimento de voz não suportado neste navegador. Use Chrome, Safari ou Edge.");
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    
    recognition.lang = "pt-PT"; // Portuguese recognition for Angola
    recognition.continuous = false;
    recognition.interimResults = true; // Show what's being heard
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
      toast(
        <div className="flex items-center gap-3">
          <div className="animate-pulse text-3xl">🎤</div>
          <div>
            <p className="font-bold">A ouvir...</p>
            <p className="text-xs">Diga qual peça você precisa</p>
            <p className="text-xs text-gray-500">Ex: "pastilhas de travão para Toyota Corolla"</p>
          </div>
        </div>,
        { duration: 15000 }
      );
    };

    recognition.onresult = async (event) => {
      const transcript = event.results[0][0].transcript;
      setIsListening(false);
      
      // Display what was heard
      toast.success(`Ouvi: "${transcript}"`);
      
      // NEW: Create text suggestions based on voice input
      try {
        // First, try to search for matching parts
        const searchResponse = await axios.get(`${API}/car-parts?status=approved&search=${encodeURIComponent(transcript)}`);
        
        if (searchResponse.data && searchResponse.data.length > 0) {
          // Found matching parts - display them
          setParts(searchResponse.data);
          setFilteredParts(searchResponse.data);
          
          // Create written suggestions
          const suggestions = searchResponse.data.slice(0, 3).map(part => 
            `${part.title} - ${part.car_brand} ${part.car_model} (${part.price} Kzs)`
          ).join('\n');
          
          toast(<div className="space-y-2">
            <p className="font-bold">✅ Peças Encontradas:</p>
            <p className="text-sm whitespace-pre-line">{suggestions}</p>
          </div>, { duration: 8000 });
          
          window.scrollTo({ top: 800, behavior: 'smooth' });
        } else {
          // No parts found - create request and suggest mechanic
          const response = await axios.post(
            `${API}/voice-request`,
            {
              description: transcript,
              source: "voice"
            },
            { headers: { Authorization: `Bearer ${token}` } }
          );
          
          if (response.data.success) {
            // Show suggestions with mechanic recommendation
            toast(<div className="space-y-3 p-2">
              <p className="font-bold text-green-700">✓ Pedido Criado com Sucesso!</p>
              <p className="text-sm">Vendedores foram notificados sobre:</p>
              <p className="text-sm font-semibold bg-blue-50 p-2 rounded">
                {response.data.parsed_data?.part_name || transcript}
              </p>
              <div className="border-t pt-2 mt-2">
                <p className="text-sm font-semibold text-purple-700">💡 Sugestão:</p>
                <p className="text-xs text-gray-700">
                  Para diagnóstico profissional, visite um mecânico especializado.
                  Recomendamos agendar uma avaliação completa do veículo.
                </p>
              </div>
              <button 
                onClick={() => setShowPartRequests(true)}
                className="text-xs bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700 w-full"
              >
                Ver Meus Pedidos →
              </button>
            </div>, { duration: 12000 });
          }
        }
      } catch (error) {
        toast.error("Erro ao processar pedido: " + (error.response?.data?.detail || error.message));
      }
    };

    recognition.onerror = (event) => {
      setIsListening(false);
      let errorMsg = "Erro no reconhecimento de voz";
      
      if (event.error === 'no-speech') {
        errorMsg = "Não ouvi nada. Fale mais alto e tente novamente.";
      } else if (event.error === 'audio-capture') {
        errorMsg = "Microfone não encontrado. Verifique se está conectado.";
      } else if (event.error === 'not-allowed') {
        errorMsg = "Permissão de microfone negada. Clique para ver como ativar.";
        setShowMicrophoneGuide(true);
      } else if (event.error === 'network') {
        errorMsg = "Erro de rede. Verifique sua conexão com a internet.";
      }
      
      toast.error(errorMsg, { duration: 5000 });
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    try {
      recognition.start();
    } catch (error) {
      setIsListening(false);
      toast.error("Erro ao iniciar reconhecimento de voz. Verifique se o microfone está disponível.");
    }
  };

  const handleAISearch = async (e) => {
    e.preventDefault();
    if (!problemDescription.trim()) return;
    
    setAiLoading(true);
    try {
      // Search actual database for matching parts
      const searchQuery = problemDescription.toLowerCase();
      
      // Fetch all approved parts
      const partsResponse = await axios.get(`${API}/car-parts?status=approved`);
      const allParts = partsResponse.data;
      
      // Smart search: match title, description, part_type, car_brand, car_model
      const matchedParts = allParts.filter(part => {
        const searchableText = `${part.title} ${part.description} ${part.part_type} ${part.car_brand || ''} ${part.car_model} ${part.category}`.toLowerCase();
        return searchableText.includes(searchQuery) ||
               searchQuery.split(' ').some(word => word.length > 3 && searchableText.includes(word));
      });
      
      if (matchedParts.length > 0) {
        // Show actual products found
        setParts(matchedParts);
        setFilteredParts(matchedParts);
        setSelectedCar(null);
        setSelectedCategory(null);
        toast.success(`Encontrados ${matchedParts.length} peças!`);
        window.scrollTo({ top: 800, behavior: 'smooth' });
      } else {
        // No matches, use AI to suggest
        const formData = new URLSearchParams();
        formData.append('problem', problemDescription);
        
        const response = await axios.post(`${API}/search/ai-problem`, formData, {
          headers: { "Content-Type": "application/x-www-form-urlencoded" }
        });
        
        setAiSuggestions(response.data);
        setShowAISearch(true);
      }
    } catch (error) {
      toast.error("Erro na pesquisa");
    } finally {
      setAiLoading(false);
      setProblemDescription("");
    }
  };

  const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  // 2-Step Search Functions
  const start4StepSearch = () => {
    setShow4StepSearch(true);
    setSearchStep(1);
    setSelectedBrand("");
    setSelectedModel("");
    setSelectedQuality("");
    setSelectedSearchCategory("");
  };

  const reset4StepSearch = () => {
    setSearchStep(1);
    setSelectedBrand("");
    setSelectedModel("");
    setSelectedQuality("");
    setSelectedSearchCategory("");
    fetchAllParts();
  };

  const handle4StepNext = async () => {
    if (searchStep === 1 && selectedBrand && selectedModel) {
      setSearchStep(2);
    } else if (searchStep === 2 && selectedQuality) {
      setSearchStep(3);
    } else if (searchStep === 3 && selectedSearchCategory) {
      setSearchStep(4);
      await fetch4StepParts();
    }
  };

  const handle4StepBack = () => {
    if (searchStep > 1) {
      setSearchStep(searchStep - 1);
    }
  };

  const fetch4StepParts = async () => {
    try {
      setLoading(true);
      // Build query params
      let url = `${API}/car-parts?status=approved`;
      
      if (selectedBrand) {
        url += `&car_brand=${encodeURIComponent(selectedBrand)}`;
      }
      if (selectedModel) {
        url += `&car_model=${encodeURIComponent(selectedModel)}`;
      }
      if (selectedSearchCategory) {
        url += `&category=${encodeURIComponent(selectedSearchCategory)}`;
      }
      
      const response = await axios.get(url);
      let results = response.data;
      
      // Filter by quality in frontend (if quality field exists in parts)
      if (selectedQuality && results.length > 0) {
        // Quality filtering can be added here if backend supports it
        // For now, we'll show all results
      }
      
      setParts(results);
      setFilteredParts(results);
      setShow4StepSearch(false);
      
      if (results.length === 0) {
        toast.error("Nenhuma peça encontrada com esses critérios");
      } else {
        toast.success(`${results.length} peças encontradas!`);
      }
      
      window.scrollTo({ top: 800, behavior: 'smooth' });
    } catch (error) {
      toast.error("Erro ao buscar peças");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Fixed Ad Zones */}
      <TopCenterAd />
      <BottomCenterAd />
      <LeftTopCornerAd />
      <LeftBottomCornerAd />
      
      {/* Header - BOLD PROMINENT LOGO matching navigation buttons */}
      <header className="bg-white shadow-xl border-b-4 border-red-600 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex justify-between items-center gap-6">
            {/* Logo Section - Equal Visual Weight to Nav Buttons */}
            <div className="flex items-center">
              <div className="bankada-logo-container" style={{minWidth: '200px'}}>
                <img 
                  src="https://customer-assets.emergentagent.com/job_motorspare-market/artifacts/4kzj2l9t_Bankada_logo.jpg" 
                  alt="BANKADA" 
                  className="bankada-logo-image-compact"
                />
                <p className="bankada-tagline-compact font-bold">Mercado Digital de Peças Auto</p>
              </div>
            </div>
            {/* Navigation Buttons - Balanced with Logo */}
            <div className="flex items-center gap-3 flex-wrap">
              <Button
                onClick={start4StepSearch}
                className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white font-bold shadow-lg hover:shadow-xl transition-all px-5 py-3"
              >
                🔍 Busca em 2 Passos
              </Button>
              <Button
                onClick={() => setShowBulkUpload(true)}
                className="bg-gradient-to-r from-orange-600 to-orange-700 hover:from-orange-700 hover:to-orange-800 text-white font-bold shadow-lg hover:shadow-xl transition-all px-5 py-3"
              >
                📋 Upload Lista
              </Button>
              <Button
                onClick={() => setShowPartRequests(true)}
                className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-bold shadow-lg hover:shadow-xl transition-all px-5 py-3"
              >
                📝 Meus Pedidos
              </Button>
              <Button
                onClick={() => setShowAISearch(true)}
                className="bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white font-bold shadow-lg hover:shadow-xl transition-all px-5 py-3"
              >
                🤖 Busca Inteligente
              </Button>
              <Button
                onClick={() => handleVoiceRequest()}
                className={`bg-gradient-to-r from-pink-600 to-pink-700 hover:from-pink-700 hover:to-pink-800 text-white font-bold shadow-lg hover:shadow-xl transition-all px-5 py-3 ${isListening ? 'animate-pulse ring-4 ring-pink-300' : ''}`}
                disabled={isListening}
              >
                {isListening ? '🎤 A ouvir...' : '🎤 Pedir por Voz'}
              </Button>
              {selectedCar && (
                <Button
                  onClick={() => { setSelectedCar(null); setSelectedCategory(null); fetchAllParts(); }}
                  variant="outline"
                  size="sm"
                >
                  ✕ Limpar Filtro
                </Button>
              )}
              <Button
                onClick={() => setShowGarageModal(true)}
                variant="outline"
                className="bg-blue-50 hover:bg-blue-100 border-blue-300"
              >
                🚗 Minha Garagem
              </Button>
              <Button
                onClick={() => setShowCart(true)}
                className="relative bg-red-600 hover:bg-red-700 text-white"
                data-testid="cart-btn"
              >
                🛒 {cart.length > 0 && (
                  <span className="absolute -top-2 -right-2 bg-yellow-500 text-black text-xs rounded-full w-6 h-6 flex items-center justify-center font-bold">
                    {cart.length}
                  </span>
                )}
              </Button>
              <Button onClick={() => setShowOrders(true)} variant="outline">
                📦 Pedidos
              </Button>
              <Button onClick={toggleLanguage} variant="outline" data-testid="language-toggle-btn">
                {language === "en" ? "🇵🇹 PT" : "🇬🇧 EN"}
              </Button>
              <Button onClick={onLogout} variant="outline" className="text-red-600 hover:text-red-700" data-testid="logout-btn">
                Sair
              </Button>
            </div>
          </div>

        </div>
      </header>

      {/* Hero Section - Advertising Space */}
      <div className="bg-gradient-to-r from-red-600 via-yellow-500 to-slate-800 py-16">
        <div className="max-w-7xl mx-auto px-4">
          <div className="bg-white rounded-2xl p-10 shadow-2xl border-4 border-white/30">
            <div className="text-center">
              <p className="text-3xl font-bold text-slate-700 mb-2">📢 ESPAÇO PUBLICITÁRIO</p>
              <p className="text-xl text-slate-600 mb-3">Anuncie a sua empresa automotiva aqui</p>
              <p className="text-base text-slate-500">Tamanho: 1400x300px | Visibilidade máxima no topo da página</p>
              <div className="mt-4 inline-block px-8 py-3 bg-red-600 text-white rounded-full font-bold text-lg">
                Contacte-nos para reservar este espaço
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2-Step Search Promotion Section */}
      <div className="bg-gradient-to-br from-green-50 to-emerald-100 py-12 border-b-4 border-green-300">
        <div className="max-w-5xl mx-auto px-6">
          <div className="text-center mb-8">
            <h2 className="text-4xl font-bold text-green-900 mb-3">🔍 Busca Simplificada em 2 Passos</h2>
            <p className="text-xl text-green-800">Encontre a peça perfeita rapidamente! Simples, intuitivo e eficaz!</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8 max-w-3xl mx-auto">
            <div className="bg-white p-8 rounded-xl shadow-lg border-2 border-green-200">
              <div className="text-6xl mb-4 text-center">🚗</div>
              <h3 className="font-bold text-2xl text-center text-slate-800 mb-3">1. Seu Carro & Busca</h3>
              <p className="text-base text-slate-600 text-center">Marca, modelo e palavras-chave</p>
            </div>
            
            <div className="bg-white p-8 rounded-xl shadow-lg border-2 border-green-200">
              <div className="text-6xl mb-4 text-center">✅</div>
              <h3 className="font-bold text-2xl text-center text-slate-800 mb-3">2. Filtros & Resultados</h3>
              <p className="text-base text-slate-600 text-center">Qualidade e categoria (opcional)</p>
            </div>
          </div>

          <div className="text-center">
            <Button
              onClick={start4StepSearch}
              className="bg-gradient-to-r from-green-600 to-emerald-700 hover:from-green-700 hover:to-emerald-800 text-white px-12 py-6 text-2xl font-bold rounded-2xl shadow-2xl transform hover:scale-105 transition-all"
            >
              🔍 Começar Busca em 2 Passos
            </Button>
            <p className="text-sm text-green-700 mt-4">✨ Método simplificado e rápido para encontrar peças!</p>
          </div>
        </div>
      </div>

      {/* Main Hero Banner Ad Zone 7 */}
      <div className="flex justify-center py-4">
        <MainHeroBannerAd />
      </div>

      {/* Smart Search Bar Section */}
      <div className="bg-white py-10 border-b-2 border-slate-200">
        <div className="max-w-4xl mx-auto px-6">
          <h3 className="text-2xl font-bold text-slate-800 mb-4 text-center">🤖 Busca Inteligente de Peças</h3>
          <form onSubmit={handleAISearch} className="flex gap-3">
            <input
              type="text"
              value={problemDescription}
              onChange={(e) => setProblemDescription(e.target.value)}
              placeholder="Ex: Air filter para Toyota Rush, Radiador para Honda Civic..."
              className="flex-1 px-6 py-4 rounded-xl text-slate-800 text-lg shadow-lg border-2 border-slate-300 focus:outline-none focus:border-red-500"
              disabled={aiLoading}
            />
            <Button
              type="submit"
              className="px-8 py-4 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white rounded-xl text-lg font-bold shadow-lg"
              disabled={aiLoading}
            >
              {aiLoading ? (
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  A analisar...
                </div>
              ) : (
                <>🔍 Buscar</>
              )}
            </Button>
          </form>
          <p className="text-sm text-slate-600 mt-3 text-center">
            💡 Descreva o problema do seu carro - a IA recomenda a solução e as peças necessárias
          </p>
        </div>
      </div>

      {/* Category Navigation */}
      <div className="bg-white py-8 border-b-4 border-slate-200">
        <div className="max-w-[1600px] mx-auto px-6">
          <h3 className="text-3xl font-bold text-slate-800 mb-8 text-center">Explorar por Categoria</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
            {CATEGORIES.map((category) => (
              <Card
                key={category.id}
                onClick={() => {
                  setSelectedCategory(category.id);
                  setSelectedCar(null);
                  window.scrollTo({ top: 800, behavior: 'smooth' });
                }}
                className="p-6 cursor-pointer hover:shadow-2xl hover:scale-110 transition-all duration-300 border-3 border-slate-200 hover:border-red-500 bg-gradient-to-br from-white to-slate-50"
              >
                <div className="text-center">
                  <div className="text-5xl mb-3">{category.icon}</div>
                  <h4 className="text-sm font-bold text-slate-800 leading-tight">{language === "pt" ? category.namePt : category.nameEn}</h4>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-[1600px] mx-auto px-6 py-12">
        <div className="flex justify-between items-center mb-8">
          <h2 className="text-3xl font-bold text-slate-800">
            {selectedCategory ? (
              <span>{CATEGORIES.find(c => c.id === selectedCategory)?.icon} {language === "pt" ? CATEGORIES.find(c => c.id === selectedCategory)?.namePt : CATEGORIES.find(c => c.id === selectedCategory)?.nameEn}</span>
            ) : selectedCar ? (
              <span>🚗 Peças para {selectedCar.car_model}</span>
            ) : (
              <span>📦 Todas as Peças</span>
            )}
          </h2>
          <div className="flex items-center gap-3">
            <p className="text-lg text-slate-600 font-semibold">{filteredParts.length} peças encontradas</p>
            {(selectedCar || selectedCategory) && (
              <Button
                onClick={() => {
                  setSelectedCar(null);
                  setSelectedCategory(null);
                  fetchAllParts();
                }}
                variant="outline"
                size="sm"
              >
                Ver Todas
              </Button>
            )}
          </div>
        </div>
        
        {filteredParts.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-6xl mb-4">😔</div>
            <p className="text-xl text-slate-600 mb-4">Nenhuma peça disponível nesta categoria para o seu carro</p>
            <Button onClick={() => setSelectedCategory(null)} className="mt-6 bg-red-600 hover:bg-red-700" variant="outline">
              Tentar outra categoria
            </Button>
          </div>
        ) : (
          <div className="flex gap-6">
            {/* Left Sidebar Ad */}
            <div className="hidden xl:block">
              <CenterLeftSidebarAd />
            </div>
            
            {/* Products Grid - Smaller, More Compact Cards */}
            <div className="flex-1">
              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4">
            {displayedParts.map((part) => (
              <Card key={part.id} className="product-card-compact overflow-hidden hover:shadow-lg transition-all duration-300 border hover:border-red-500" data-testid={`part-card-${part.id}`}>
                <div 
                  className="relative h-40 overflow-hidden bg-slate-100 cursor-pointer group"
                  onClick={() => openImageGallery(part.images, 0)}
                >
                  <img
                    src={part.images[0] || "https://via.placeholder.com/300"}
                    alt={part.title}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-all duration-300 flex items-center justify-center">
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 text-white text-center">
                      <svg className="w-10 h-10 mx-auto mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                      <p className="font-semibold text-xs">{part.images.length} fotos</p>
                    </div>
                  </div>
                  <div className="absolute top-2 right-2 bg-red-600 text-white px-2 py-1 rounded-full font-bold text-sm shadow-lg product-price">
                    {part.price} Kz
                  </div>
                  <div className="absolute bottom-2 left-2 bg-black/70 text-white px-2 py-0.5 rounded-full text-xs">
                    {part.category || part.part_type}
                  </div>
                </div>
                <div className="p-3">
                  <h3 className="product-title font-bold text-sm mb-1 text-slate-800 line-clamp-2">{part.title}</h3>
                  <div className="text-xs text-slate-600 space-y-0.5 mb-2">
                    <p className="flex items-center gap-1 truncate">
                      <span>🚗</span> {part.car_brand}
                    </p>
                    <p className="flex items-center gap-1 truncate">
                      <span>📋</span> {part.car_model}
                    </p>
                    {/* Quality Badge */}
                    {part.quality && (
                      <div className="mt-1">
                        <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          part.quality === 'Genuína' ? 'bg-green-100 text-green-700' :
                          part.quality === 'Primeira Linha' ? 'bg-blue-100 text-blue-700' :
                          part.quality === 'Segunda Linha' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-gray-100 text-gray-700'
                        }`}>
                          {part.quality}
                        </span>
                      </div>
                    )}
                  </div>
                  <Button
                    onClick={() => addToCart(part)}
                    className="w-full bg-red-600 hover:bg-red-700 text-white h-8 text-xs font-semibold"
                    data-testid={`add-to-cart-${part.id}`}
                  >
                    ➕ Carrinho
                  </Button>
                </div>
              </Card>
            ))}
              </div>
              
              {/* Infinite Scroll Trigger */}
              {hasMore && (
                <div ref={loadMoreRef} className="flex justify-center items-center py-8">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-red-600"></div>
                  <p className="ml-4 text-slate-600 font-semibold">A carregar mais peças...</p>
                </div>
              )}
              
              {!hasMore && displayedParts.length > 0 && (
                <div className="text-center py-8">
                  <p className="text-slate-600 font-semibold">✓ Todas as peças carregadas ({filteredParts.length} total)</p>
                </div>
              )}
            </div>
            
            {/* Right Sidebar Ad */}
            <div className="hidden xl:block">
              <CenterRightSidebarAd />
            </div>
          </div>
        )}
      </main>

      {/* AI Problem Search Modal */}
      <Dialog open={showAISearch} onOpenChange={(open) => { setShowAISearch(open); if (!open) { setAiSuggestions(null); setProblemDescription(""); } }}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl">🤖 Busca Inteligente de Peças</DialogTitle>
          </DialogHeader>
          
          {!aiSuggestions ? (
            <div>
              <p className="text-slate-600 mb-6">
                Descreva o problema do seu carro e nossa IA vai sugerir as peças que você pode precisar.
              </p>
              
              <form onSubmit={handleAISearch} className="space-y-4">
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="font-medium text-lg">Qual é o problema?</label>
                    {voiceSupported && (
                      <Button
                        type="button"
                        onClick={startVoiceSearch}
                        disabled={isListening || aiLoading}
                        className={`bg-red-600 hover:bg-red-700 text-white px-4 py-2 font-bold ${isListening ? 'animate-pulse ring-4 ring-red-300' : ''}`}
                        data-testid="voice-search-btn"
                      >
                        {isListening ? "🎤 A ouvir..." : "🎤 Usar Voz"}
                      </Button>
                    )}
                  </div>
                  <textarea
                    value={problemDescription}
                    onChange={(e) => setProblemDescription(e.target.value)}
                    placeholder="Ex: O meu carro está a sobreaquecer, o motor está muito quente..."
                    className="w-full px-4 py-3 border border-slate-300 rounded-md min-h-[120px] text-base"
                    required
                    disabled={aiLoading}
                  />
                </div>
                
                <Button 
                  type="submit" 
                  className="w-full h-14 text-lg bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white"
                  disabled={aiLoading}
                >
                  {aiLoading ? (
                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Analisando...
                    </div>
                  ) : (
                    "🔍 Analisar Problema"
                  )}
                </Button>
              </form>
              
              <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-sm text-yellow-800">
                  ⚠️ <strong>Importante:</strong> Estas são apenas sugestões. Sempre consulte um mecânico especializado para diagnóstico preciso.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Problem Summary */}
              <div className="bg-blue-50 p-5 rounded-lg border-2 border-blue-300">
                <h3 className="font-bold text-blue-900 text-lg mb-2">🔍 Problema Identificado:</h3>
                <p className="text-blue-800 text-base">{aiSuggestions.problem_summary || problemDescription}</p>
              </div>
              
              {/* Recommended Solution */}
              {aiSuggestions.solution && (
                <div className="bg-green-50 p-5 rounded-lg border-2 border-green-300">
                  <h3 className="font-bold text-green-900 text-lg mb-3">✅ Solução Recomendada:</h3>
                  <p className="text-green-800 text-base leading-relaxed">{aiSuggestions.solution}</p>
                </div>
              )}
              
              {/* Suggested Parts */}
              {aiSuggestions.suggested_parts && aiSuggestions.suggested_parts.length > 0 && (
                <div>
                  <h3 className="font-bold text-xl text-slate-800 mb-4">🔧 Peças Necessárias para a Solução:</h3>
                  <div className="space-y-3">
                    {aiSuggestions.suggested_parts.map((part, idx) => (
                      <div key={idx} className="p-4 border border-slate-200 rounded-lg hover:bg-slate-50">
                        <div className="flex items-start gap-3">
                          <div className="text-3xl">
                            {CATEGORIES.find(c => c.id === part.category)?.icon || "🔧"}
                          </div>
                          <div className="flex-1">
                            <h4 className="font-semibold text-slate-800">{part.name}</h4>
                            <p className="text-sm text-slate-600 mt-1">{part.reason}</p>
                            <span className="inline-block mt-2 px-3 py-1 bg-slate-100 text-slate-700 text-xs rounded-full">
                              {part.category}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              {/* Warning */}
              <div className="p-5 bg-red-50 border-2 border-red-300 rounded-lg">
                <p className="text-red-800 font-semibold text-lg mb-2">
                  ⚠️ AVISO IMPORTANTE
                </p>
                <p className="text-red-700">
                  {aiSuggestions.warning || "Estas são apenas sugestões baseadas na descrição. SEMPRE consulte um mecânico especializado antes de comprar qualquer peça. Um diagnóstico profissional é essencial para garantir a compra correta."}
                </p>
              </div>
              
              {/* Action Buttons */}
              <div className="flex gap-3">
                <Button
                  onClick={() => { setAiSuggestions(null); setProblemDescription(""); }}
                  variant="outline"
                  className="flex-1"
                >
                  Nova Pesquisa
                </Button>
                <Button
                  onClick={() => { setShowAISearch(false); setAiSuggestions(null); }}
                  className="flex-1 bg-blue-600 hover:bg-blue-700"
                >
                  Ver Peças Disponíveis
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Garage Modal */}
      <Dialog open={showGarageModal} onOpenChange={setShowGarageModal}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl">🚗 Minha Garagem</DialogTitle>
          </DialogHeader>
          
          {myGarage.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">🚗</div>
              <p className="text-slate-600 mb-6">Adicione seus carros para filtrar peças facilmente</p>
              <Button onClick={() => { setShowGarageModal(false); setShowAddCar(true); }} className="bg-red-600 hover:bg-red-700">
                ➕ Adicionar Primeiro Carro
              </Button>
            </div>
          ) : (
            <div>
              <div className="flex justify-between items-center mb-6">
                <p className="text-slate-600">Selecione um carro para filtrar as peças</p>
                <Button onClick={() => { setShowGarageModal(false); setShowAddCar(true); }} variant="outline">
                  ➕ Adicionar Carro
                </Button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                {myGarage.map((car) => (
                  <Card
                    key={car.id}
                    className="p-6 cursor-pointer hover:shadow-lg transition-shadow border-2 hover:border-red-500"
                  >
                    <div className="flex items-center gap-4">
                      <div className="text-5xl">🚘</div>
                      <div className="flex-1">
                        <h3 className="text-lg font-bold text-slate-800">{car.car_name}</h3>
                        <p className="text-slate-600">{car.car_model}</p>
                        <p className="text-sm text-slate-500">Ano: {car.car_year}</p>
                      </div>
                      <div className="flex flex-col gap-2">
                        <Button
                          onClick={() => {
                            setSelectedCar(car);
                            setShowGarageModal(false);
                            setSelectedCategory(null);
                            fetchAllParts();
                          }}
                          className="bg-blue-600 hover:bg-blue-700 text-white"
                          size="sm"
                        >
                          Ver Peças
                        </Button>
                        <Button
                          onClick={(e) => { e.stopPropagation(); deleteCar(car.id); }}
                          variant="outline"
                          size="sm"
                          className="text-red-600 hover:text-red-700"
                        >
                          🗑️ Remover
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>

              {selectedCar && (
                <div className="border-t pt-6">
                  <h3 className="text-lg font-bold mb-4">Filtrar por Categoria (Opcional):</h3>
                  <div className="grid grid-cols-4 gap-3">
                    {CATEGORIES.map((category) => (
                      <Card
                        key={category.id}
                        onClick={() => {
                          setSelectedCategory(category.id);
                          setShowGarageModal(false);
                        }}
                        className="p-4 cursor-pointer hover:shadow-lg transition-all border-2 hover:border-red-500"
                      >
                        <div className="text-center">
                          <div className="text-4xl mb-2">{category.icon}</div>
                          <h4 className="text-xs font-bold text-slate-800">{language === "pt" ? category.namePt : category.nameEn}</h4>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Add Car Modal */}
      <Dialog open={showAddCar} onOpenChange={setShowAddCar}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-2xl">Adicionar Novo Carro</DialogTitle>
          </DialogHeader>
          <form onSubmit={addCarToGarage} className="space-y-4">
            <div>
              <label className="font-medium">Nome do Carro</label>
              <Input
                value={carForm.car_name}
                onChange={(e) => setCarForm({ ...carForm, car_name: e.target.value })}
                placeholder="Ex: O meu Toyota"
                className="h-12 mt-2"
                required
              />
            </div>
            <div>
              <label className="font-medium">Modelo</label>
              <Input
                value={carForm.car_model}
                onChange={(e) => setCarForm({ ...carForm, car_model: e.target.value })}
                placeholder="Ex: Toyota Corolla"
                className="h-12 mt-2"
                required
              />
            </div>
            <div>
              <label className="font-medium">Ano</label>
              <Input
                value={carForm.car_year}
                onChange={(e) => setCarForm({ ...carForm, car_year: e.target.value })}
                placeholder="Ex: 2020"
                className="h-12 mt-2"
                required
              />
            </div>
            <Button type="submit" className="w-full h-12 bg-red-600 hover:bg-red-700">
              Adicionar
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Cart Modal */}
      <Dialog open={showCart} onOpenChange={setShowCart}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" data-testid="cart-modal">
          <DialogHeader>
            <DialogTitle>{t.cart}</DialogTitle>
          </DialogHeader>
          
          {cart.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-slate-500">Your cart is empty</p>
            </div>
          ) : (
            <div className="space-y-4">
              {cart.map((item) => (
                <div key={item.id} className="flex items-center gap-4 p-4 border border-slate-200 rounded-lg" data-testid={`cart-item-${item.id}`}>
                  <img
                    src={item.images[0] || "https://via.placeholder.com/80"}
                    alt={item.title}
                    className="w-20 h-20 object-cover rounded"
                  />
                  <div className="flex-1">
                    <h3 className="font-semibold text-slate-800">{item.title}</h3>
                    <p className="text-sm text-slate-600">{item.car_model}</p>
                    <p className="font-bold text-blue-600 mt-1">{item.price} AOA</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => updateQuantity(item.id, -1)}
                      data-testid={`decrease-qty-${item.id}`}
                    >
                      -
                    </Button>
                    <span className="w-8 text-center font-semibold">{item.quantity}</span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => updateQuantity(item.id, 1)}
                      data-testid={`increase-qty-${item.id}`}
                    >
                      +
                    </Button>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-red-600"
                    onClick={() => removeFromCart(item.id)}
                    data-testid={`remove-item-${item.id}`}
                  >
                    Remove
                  </Button>
                </div>
              ))}
              
              <div className="border-t pt-4 mt-4">
                <div className="flex justify-between items-center text-xl font-bold mb-4">
                  <span>{t.totalAmount}:</span>
                  <span className="text-blue-600">{cartTotal.toFixed(2)} AOA</span>
                </div>
                <Button
                  onClick={handleCheckout}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white h-12 text-lg"
                  data-testid="checkout-btn"
                >
                  {t.checkout}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Image Gallery Modal */}
      <Dialog open={showImageGallery} onOpenChange={setShowImageGallery}>
        <DialogContent className="max-w-6xl max-h-[95vh] p-0 bg-black">
          <div className="relative">
            {/* Close button */}
            <button
              onClick={() => setShowImageGallery(false)}
              className="absolute top-4 right-4 z-50 bg-white/90 hover:bg-white rounded-full w-12 h-12 flex items-center justify-center text-black font-bold text-2xl"
            >
              ✕
            </button>
            
            {/* Image counter */}
            <div className="absolute top-4 left-4 z-50 bg-black/70 text-white px-4 py-2 rounded-full font-bold">
              {currentImageIndex + 1} / {selectedPartImages.length}
            </div>
            
            {/* Main image */}
            <div className="relative flex items-center justify-center bg-black" style={{ height: '85vh' }}>
              <img
                src={selectedPartImages[currentImageIndex]}
                alt={`Image ${currentImageIndex + 1}`}
                className="max-w-full max-h-full object-contain"
              />
            </div>
            
            {/* Navigation arrows */}
            {selectedPartImages.length > 1 && (
              <>
                <button
                  onClick={prevImage}
                  className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white rounded-full w-16 h-16 flex items-center justify-center text-black font-bold text-3xl shadow-2xl"
                >
                  ‹
                </button>
                <button
                  onClick={nextImage}
                  className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white rounded-full w-16 h-16 flex items-center justify-center text-black font-bold text-3xl shadow-2xl"
                >
                  ›
                </button>
              </>
            )}
            
            {/* Thumbnail strip */}
            <div className="bg-black/90 p-4 overflow-x-auto">
              <div className="flex gap-3 justify-center">
                {selectedPartImages.map((img, idx) => (
                  <img
                    key={idx}
                    src={img}
                    alt={`Thumbnail ${idx + 1}`}
                    onClick={() => setCurrentImageIndex(idx)}
                    className={`w-24 h-24 object-cover rounded cursor-pointer border-4 transition-all ${
                      idx === currentImageIndex ? 'border-red-500 scale-110' : 'border-white/30 hover:border-white/60'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Orders Modal */}
      <Dialog open={showOrders} onOpenChange={setShowOrders}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto" data-testid="orders-modal">
          <DialogHeader>
            <DialogTitle>{t.orders}</DialogTitle>
          </DialogHeader>
          
          {orders.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-slate-500">No orders yet</p>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => (
                <Card key={order.id} className="p-4" data-testid={`order-${order.id}`}>
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <p className="text-sm text-slate-500">Order ID: {order.id.slice(0, 8)}...</p>
                      <p className="text-sm text-slate-500">{new Date(order.created_at).toLocaleString()}</p>
                    </div>
                    <div className="text-right">
                      <span className={`badge badge-${order.status}`}>{t[order.status]}</span>
                      <p className="font-bold text-lg text-blue-600 mt-1">{order.total_amount.toFixed(2)} AOA</p>
                    </div>
                  </div>
                  
                  <div className="space-y-2 mb-4">
                    {order.items.map((item, idx) => (
                      <div key={idx} className="text-sm text-slate-600 flex justify-between">
                        <span>{item.title} x{item.quantity}</span>
                        <span className="font-semibold">{(item.price * item.quantity).toFixed(2)} AOA</span>
                      </div>
                    ))}
                  </div>
                  
                  {order.status === "pending" && (
                    <Button
                      onClick={() => confirmOrder(order.id)}
                      className="w-full bg-green-600 hover:bg-green-700 text-white"
                      data-testid={`confirm-order-${order.id}`}
                    >
                      {t.confirmReceipt}
                    </Button>
                  )}
                </Card>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* 2-Step Search Modal */}
      <Dialog open={show4StepSearch} onOpenChange={(open) => { setShow4StepSearch(open); if (!open) reset4StepSearch(); }}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl">🔍 Busca Estruturada em 4 Passos</DialogTitle>
            <p className="text-sm text-slate-600 mt-2">
              Encontre a peça perfeita respondendo 4 perguntas simples
            </p>
          </DialogHeader>

          {/* Progress Indicator */}
          <div className="flex items-center justify-between mb-8">
            {[1, 2, 3, 4].map((step) => (
              <div key={step} className="flex-1 flex items-center">
                <div className={`flex items-center justify-center w-12 h-12 rounded-full font-bold text-lg ${
                  searchStep === step ? 'bg-green-600 text-white' : 
                  searchStep > step ? 'bg-green-200 text-green-800' : 
                  'bg-slate-200 text-slate-500'
                }`}>
                  {step}
                </div>
                {step < 4 && (
                  <div className={`flex-1 h-2 mx-4 ${
                    searchStep > step ? 'bg-green-200' : 'bg-slate-200'
                  }`} />
                )}
              </div>
            ))}
          </div>

          {/* Step 1: Select Car Brand & Model */}
          {searchStep === 1 && (
            <div className="space-y-6">
              <div className="bg-green-50 p-6 rounded-lg border-2 border-green-300">
                <h3 className="font-bold text-green-900 text-xl mb-4">🚗 Passo 1: Marca e Modelo do Carro</h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="font-medium text-lg mb-2 block">Marca do Carro</label>
                    <select
                      value={selectedBrand}
                      onChange={(e) => {
                        setSelectedBrand(e.target.value);
                        setSelectedModel("");
                      }}
                      className="w-full px-4 py-3 border-2 border-slate-300 rounded-lg text-lg focus:border-green-500 focus:outline-none"
                    >
                      <option value="">Selecione a marca...</option>
                      {CAR_BRANDS.map((brand) => (
                        <option key={brand} value={brand}>{brand}</option>
                      ))}
                    </select>
                  </div>

                  {selectedBrand && (
                    <div>
                      <label className="font-medium text-lg mb-2 block">Modelo do Carro</label>
                      <select
                        value={selectedModel}
                        onChange={(e) => setSelectedModel(e.target.value)}
                        className="w-full px-4 py-3 border-2 border-slate-300 rounded-lg text-lg focus:border-green-500 focus:outline-none"
                      >
                        <option value="">Selecione o modelo...</option>
                        {CAR_MODELS[selectedBrand]?.map((model) => (
                          <option key={model} value={model}>{model}</option>
                        ))}
                      </select>
                    </div>
                  )}
              </div>

              <div className="flex justify-end">
                <Button
                  onClick={handle4StepNext}
                  disabled={!selectedBrand || !selectedModel}
                  className="bg-green-600 hover:bg-green-700 text-white px-8 py-3 text-lg"
                >
                  Próximo →
                </Button>
              </div>
            </div>
          )}

          {/* Step 2: Choose Quality Type */}
          {searchStep === 2 && (
            <div className="space-y-6">
              <div className="bg-blue-50 p-6 rounded-lg border-2 border-blue-300">
                <h3 className="font-bold text-blue-900 text-xl mb-4">⭐ Passo 2: Tipo de Qualidade</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {QUALITIES.map((quality) => (
                    <Card
                      key={quality.id}
                      onClick={() => setSelectedQuality(quality.id)}
                      className={`p-6 cursor-pointer transition-all duration-200 border-3 ${
                        selectedQuality === quality.id
                          ? 'border-blue-500 bg-blue-50 shadow-lg scale-105'
                          : 'border-slate-200 hover:border-slate-400 hover:shadow-md'
                      }`}
                    >
                      <div className="text-center">
                        <div className={`text-4xl mb-3 ${selectedQuality === quality.id ? 'animate-bounce' : ''}`}>
                          {quality.id === "Genuina" ? "💎" : 
                           quality.id === "Primeira" ? "⭐" : 
                           quality.id === "Segunda" ? "🔧" : "♻️"}
                        </div>
                        <h4 className="font-bold text-xl text-slate-800">{quality.name}</h4>
                        <p className="text-sm text-slate-600 mt-2">
                          {quality.id === "Genuina" ? "Original de fábrica" : 
                           quality.id === "Primeira" ? "Alta qualidade" : 
                           quality.id === "Segunda" ? "Qualidade padrão" : 
                           "Peças usadas"}
                        </p>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>

              <div className="flex justify-between">
                <Button
                  onClick={handle4StepBack}
                  variant="outline"
                  className="px-8 py-3 text-lg"
                >
                  ← Voltar
                </Button>
                <Button
                  onClick={handle4StepNext}
                  disabled={!selectedQuality}
                  className="bg-green-600 hover:bg-green-700 text-white px-8 py-3 text-lg"
                >
                  Próximo →
                </Button>
              </div>
            </div>
          )}

          {/* Step 3: Select Part Category */}
          {searchStep === 3 && (
            <div className="space-y-6">
              <div className="bg-purple-50 p-6 rounded-lg border-2 border-purple-300">
                <h3 className="font-bold text-purple-900 text-xl mb-4">🔧 Passo 3: Categoria da Peça</h3>
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {CATEGORIES.map((category) => (
                    <Card
                      key={category.id}
                      onClick={() => setSelectedSearchCategory(category.id)}
                      className={`p-4 cursor-pointer transition-all duration-200 border-3 ${
                        selectedSearchCategory === category.id
                          ? 'border-purple-500 bg-purple-50 shadow-lg scale-105'
                          : 'border-slate-200 hover:border-slate-400 hover:shadow-md'
                      }`}
                    >
                      <div className="text-center">
                        <div className={`text-4xl mb-2 ${selectedSearchCategory === category.id ? 'animate-bounce' : ''}`}>
                          {category.icon}
                        </div>
                        <h4 className="text-sm font-bold text-slate-800 leading-tight">{category.name}</h4>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>

              <div className="flex justify-between">
                <Button
                  onClick={handle4StepBack}
                  variant="outline"
                  className="px-8 py-3 text-lg"
                >
                  ← Voltar
                </Button>
                <Button
                  onClick={handle4StepNext}
                  disabled={!selectedSearchCategory}
                  className="bg-green-600 hover:bg-green-700 text-white px-8 py-3 text-lg"
                >
                  Ver Peças Disponíveis →
                </Button>
              </div>
            </div>
          )}

          {/* Step 4: Results Summary */}
          {searchStep === 4 && (
            <div className="space-y-6">
              <div className="bg-gradient-to-br from-blue-50 to-purple-50 p-8 rounded-xl border-2 border-blue-300">
                <h3 className="font-bold text-blue-900 text-2xl mb-6 text-center">⭐ Passo 2: Filtros e Resultados</h3>
                
                {/* Quality Filter */}
                <div className="mb-6">
                  <label className="font-medium text-lg mb-3 block">Qualidade da Peça (opcional)</label>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {QUALITIES.map((quality) => (
                      <button
                        key={quality.id}
                        onClick={() => setSelectedQuality(selectedQuality === quality.id ? "" : quality.id)}
                        className={`p-4 rounded-lg border-2 transition-all duration-200 ${
                          selectedQuality === quality.id
                            ? 'border-blue-600 bg-blue-100 shadow-lg scale-105'
                            : 'border-slate-200 hover:border-slate-400'
                        }`}
                      >
                        <div className="text-3xl mb-2">
                          {quality.id === "Genuina" ? "💎" : 
                           quality.id === "Primeira" ? "⭐" : 
                           quality.id === "Segunda" ? "🔧" : "♻️"}
                        </div>
                        <p className="text-sm font-bold">{quality.name}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Category Filter (optional) */}
                <div className="mb-6">
                  <label className="font-medium text-lg mb-3 block">Categoria da Peça (opcional)</label>
                  <select
                    value={selectedSearchCategory}
                    onChange={(e) => setSelectedSearchCategory(e.target.value)}
                    className="w-full px-4 py-3 border-2 border-slate-300 rounded-lg text-lg focus:border-blue-500 focus:outline-none"
                  >
                    <option value="">Todas as Categorias</option>
                    {CATEGORIES.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.icon} {category.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Search Summary */}
                <div className="bg-white p-6 rounded-xl border-2 border-green-300">
                  <h4 className="font-bold text-green-900 text-lg mb-3">✅ Resumo da Busca</h4>
                  <div className="space-y-2 text-base">
                    <p><strong>🚗 Carro:</strong> {selectedBrand} {selectedModel}</p>
                    {searchQuery && <p><strong>🔍 Busca:</strong> {searchQuery}</p>}
                    {selectedQuality && <p><strong>⭐ Qualidade:</strong> {QUALITIES.find(q => q.id === selectedQuality)?.name}</p>}
                    {selectedSearchCategory && <p><strong>🔧 Categoria:</strong> {CATEGORIES.find(c => c.id === selectedSearchCategory)?.name}</p>}
                  </div>
                  
                  <div className="mt-4 p-3 bg-green-100 rounded-lg text-center">
                    <p className="text-green-900 font-bold text-xl">
                      {loading ? "🔄 A carregar peças..." : `✅ ${filteredParts.length} peças encontradas!`}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex justify-between">
                <Button
                  onClick={handle4StepBack}
                  variant="outline"
                  className="px-8 py-4 text-lg"
                >
                  ← Voltar
                </Button>
                <Button
                  onClick={() => setShow4StepSearch(false)}
                  className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-10 py-4 text-xl font-bold"
                >
                  Ver Resultados 🎯
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Bulk Upload Modal */}
      <BulkUploadModal 
        isOpen={showBulkUpload} 
        onClose={() => setShowBulkUpload(false)} 
      />

      {/* Part Requests Modal */}
      <PartRequestsModal
        open={showPartRequests}
        onClose={() => setShowPartRequests(false)}
        token={token}
        userRole="buyer"
      />

      {/* Microphone Permission Guide Modal */}
      <Dialog open={showMicrophoneGuide} onOpenChange={setShowMicrophoneGuide}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-2xl flex items-center gap-3">
              <span className="text-4xl">🎤</span>
              Como Ativar o Microfone
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            {/* Chrome Instructions */}
            <div className="bg-blue-50 p-6 rounded-lg border-2 border-blue-300">
              <h3 className="font-bold text-lg mb-3 text-blue-900">🌐 Google Chrome / Edge</h3>
              <ol className="space-y-2 text-sm">
                <li className="flex gap-2">
                  <span className="font-bold">1.</span>
                  <span>Clique no ícone <strong>🔒 cadeado</strong> ou <strong>ℹ️</strong> na barra de endereço (ao lado de "bankada.ao")</span>
                </li>
                <li className="flex gap-2">
                  <span className="font-bold">2.</span>
                  <span>Encontre <strong>"Microfone"</strong> na lista de permissões</span>
                </li>
                <li className="flex gap-2">
                  <span className="font-bold">3.</span>
                  <span>Selecione <strong>"Permitir"</strong></span>
                </li>
                <li className="flex gap-2">
                  <span className="font-bold">4.</span>
                  <span>Recarregue a página (pressione F5)</span>
                </li>
              </ol>
            </div>

            {/* Safari Instructions */}
            <div className="bg-purple-50 p-6 rounded-lg border-2 border-purple-300">
              <h3 className="font-bold text-lg mb-3 text-purple-900">🧭 Safari (Mac)</h3>
              <ol className="space-y-2 text-sm">
                <li className="flex gap-2">
                  <span className="font-bold">1.</span>
                  <span>Clique em <strong>Safari</strong> no menu superior → <strong>Preferências</strong></span>
                </li>
                <li className="flex gap-2">
                  <span className="font-bold">2.</span>
                  <span>Vá para aba <strong>Sites</strong> → <strong>Microfone</strong></span>
                </li>
                <li className="flex gap-2">
                  <span className="font-bold">3.</span>
                  <span>Encontre "bankada.ao" e selecione <strong>"Permitir"</strong></span>
                </li>
                <li className="flex gap-2">
                  <span className="font-bold">4.</span>
                  <span>Recarregue a página</span>
                </li>
              </ol>
            </div>

            {/* Firefox Instructions */}
            <div className="bg-orange-50 p-6 rounded-lg border-2 border-orange-300">
              <h3 className="font-bold text-lg mb-3 text-orange-900">🦊 Firefox</h3>
              <ol className="space-y-2 text-sm">
                <li className="flex gap-2">
                  <span className="font-bold">1.</span>
                  <span>Clique no ícone <strong>🔒</strong> na barra de endereço</span>
                </li>
                <li className="flex gap-2">
                  <span className="font-bold">2.</span>
                  <span>Clique em <strong>"Limpar permissões e tentar novamente"</strong></span>
                </li>
                <li className="flex gap-2">
                  <span className="font-bold">3.</span>
                  <span>Quando aparecer o popup, clique em <strong>"Permitir"</strong></span>
                </li>
              </ol>
            </div>

            {/* Mobile Instructions */}
            <div className="bg-green-50 p-6 rounded-lg border-2 border-green-300">
              <h3 className="font-bold text-lg mb-3 text-green-900">📱 Mobile (Android/iPhone)</h3>
              <ol className="space-y-2 text-sm">
                <li className="flex gap-2">
                  <span className="font-bold">Android:</span>
                  <span>Configurações → Apps → Chrome/Navegador → Permissões → Microfone → <strong>Permitir</strong></span>
                </li>
                <li className="flex gap-2">
                  <span className="font-bold">iPhone:</span>
                  <span>Ajustes → Safari → Microfone → <strong>Permitir</strong></span>
                </li>
              </ol>
            </div>

            <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-300">
              <p className="text-sm text-yellow-900">
                <strong>💡 Dica:</strong> Depois de ativar, recarregue a página (F5 ou ↻) e tente novamente!
              </p>
            </div>

            <div className="flex gap-3">
              <Button
                onClick={() => {
                  setShowMicrophoneGuide(false);
                  window.location.reload();
                }}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
              >
                ↻ Recarregar Página
              </Button>
              <Button
                onClick={() => setShowMicrophoneGuide(false)}
                variant="outline"
                className="flex-1"
              >
                Fechar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default BuyerMarketplace;
