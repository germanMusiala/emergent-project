import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import axios from "axios";

const API = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

// All 21 provinces of Angola (including recent additions)
const DEFAULT_ANGOLA_PROVINCES = [
  {
    id: 1,
    name: "Luanda",
    capital: "Luanda",
    image: "https://images.unsplash.com/photo-1611348524140-53c9a25263d6?w=1200&h=600&fit=crop",
    landmark: "Fortaleza de São Miguel",
    description: "Capital vibrante com arquitectura colonial",
    quote: "98% dos nossos clientes em Luanda recebem peças em 24h!",
    customers: "45.000+",
    satisfaction: 98,
    deliveryDays: "1-2",
    stores: 120,
    icon: "🏙️",
    isActive: true
  },
  {
    id: 2,
    name: "Benguela",
    capital: "Benguela",
    image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200&h=600&fit=crop",
    landmark: "Praia Morena",
    description: "Belas praias e herança ferroviária",
    quote: "Benguela confia em nós há mais de 5 anos!",
    customers: "12.500+",
    satisfaction: 96,
    deliveryDays: "2-3",
    stores: 45,
    icon: "🏖️",
    isActive: true
  },
  {
    id: 3,
    name: "Huambo",
    capital: "Huambo",
    image: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&h=600&fit=crop",
    landmark: "Planalto Central",
    description: "O celeiro de Angola no planalto",
    quote: "Huambo - Entregas rápidas mesmo nas zonas rurais!",
    customers: "8.200+",
    satisfaction: 95,
    deliveryDays: "2-4",
    stores: 32,
    icon: "🌾",
    isActive: true
  },
  {
    id: 4,
    name: "Huíla",
    capital: "Lubango",
    image: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=1200&h=600&fit=crop",
    landmark: "Serra da Leba & Cristo Rei",
    description: "Paisagens deslumbrantes e clima ameno",
    quote: "Da Serra da Leba ao seu carro - qualidade garantida!",
    customers: "7.800+",
    satisfaction: 97,
    deliveryDays: "2-4",
    stores: 28,
    icon: "⛰️",
    isActive: true
  },
  {
    id: 5,
    name: "Cabinda",
    capital: "Cabinda",
    image: "https://images.unsplash.com/photo-1518495973542-4542c06a5843?w=1200&h=600&fit=crop",
    landmark: "Floresta do Maiombe",
    description: "Enclave rico em petróleo e floresta tropical",
    quote: "Cabinda recebe peças premium com frete especial!",
    customers: "4.500+",
    satisfaction: 94,
    deliveryDays: "3-5",
    stores: 18,
    icon: "🌴",
    isActive: true
  },
  {
    id: 6,
    name: "Namibe",
    capital: "Moçâmedes",
    image: "https://images.unsplash.com/photo-1509316785289-025f5b846b35?w=1200&h=600&fit=crop",
    landmark: "Deserto do Namibe",
    description: "Deserto encontra o oceano",
    quote: "Do deserto ao seu motor - entrega garantida!",
    customers: "3.200+",
    satisfaction: 95,
    deliveryDays: "3-5",
    stores: 15,
    icon: "🏜️",
    isActive: true
  },
  {
    id: 7,
    name: "Cunene",
    capital: "Ondjiva",
    image: "https://images.unsplash.com/photo-1516026672322-bc52d61a55d5?w=1200&h=600&fit=crop",
    landmark: "Quedas do Ruacaná",
    description: "Terra dos Himba e quedas espectaculares",
    quote: "Cunene confia na BANKADA para peças de qualidade!",
    customers: "2.800+",
    satisfaction: 93,
    deliveryDays: "4-6",
    stores: 12,
    icon: "💧",
    isActive: true
  },
  {
    id: 8,
    name: "Cuando Cubango",
    capital: "Menongue",
    image: "https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?w=1200&h=600&fit=crop",
    landmark: "Rio Cubango",
    description: "Natureza selvagem e rios majestosos",
    quote: "Mesmo no fim do mundo, chegamos até si!",
    customers: "1.900+",
    satisfaction: 92,
    deliveryDays: "5-7",
    stores: 8,
    icon: "🦁",
    isActive: true
  },
  {
    id: 9,
    name: "Moxico",
    capital: "Luena",
    image: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=1200&h=600&fit=crop",
    landmark: "Nascente do Zambeze",
    description: "A maior província de Angola",
    quote: "Moxico - Grande em território, grande em satisfação!",
    customers: "2.100+",
    satisfaction: 91,
    deliveryDays: "5-7",
    stores: 10,
    icon: "🌊",
    isActive: true
  },
  {
    id: 10,
    name: "Lunda Norte",
    capital: "Dundo",
    image: "https://images.unsplash.com/photo-1573408301185-9146fe634ad0?w=1200&h=600&fit=crop",
    landmark: "Minas de Diamantes",
    description: "Terra dos diamantes angolanos",
    quote: "Peças brilhantes como diamantes para Lunda Norte!",
    customers: "3.400+",
    satisfaction: 94,
    deliveryDays: "4-6",
    stores: 14,
    icon: "💎",
    isActive: true
  },
  {
    id: 11,
    name: "Lunda Sul",
    capital: "Saurimo",
    image: "https://images.unsplash.com/photo-1551632811-561732d1e306?w=1200&h=600&fit=crop",
    landmark: "Museu do Dundo",
    description: "Rica herança cultural Tchokwe",
    quote: "Lunda Sul - Cultura e qualidade em cada peça!",
    customers: "2.600+",
    satisfaction: 93,
    deliveryDays: "4-6",
    stores: 11,
    icon: "🎭",
    isActive: true
  },
  {
    id: 12,
    name: "Malanje",
    capital: "Malanje",
    image: "https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?w=1200&h=600&fit=crop",
    landmark: "Pedras Negras de Pungo Andongo",
    description: "Formações rochosas místicas",
    quote: "Sólidos como as Pedras Negras - é a nossa promessa!",
    customers: "4.100+",
    satisfaction: 95,
    deliveryDays: "3-5",
    stores: 16,
    icon: "🪨",
    isActive: true
  },
  {
    id: 13,
    name: "Cuanza Norte",
    capital: "N'dalatando",
    image: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1200&h=600&fit=crop",
    landmark: "Plantações de Café",
    description: "O coração cafeeiro de Angola",
    quote: "Tão energizante quanto o café de Cuanza Norte!",
    customers: "3.800+",
    satisfaction: 96,
    deliveryDays: "2-4",
    stores: 15,
    icon: "☕",
    isActive: true
  },
  {
    id: 14,
    name: "Cuanza Sul",
    capital: "Sumbe",
    image: "https://images.unsplash.com/photo-1559827291-72ee739d0d9a?w=1200&h=600&fit=crop",
    landmark: "Barragem de Cambambe",
    description: "Energia hidroeléctrica e agricultura",
    quote: "Cuanza Sul - Energia para o seu veículo!",
    customers: "4.500+",
    satisfaction: 95,
    deliveryDays: "2-4",
    stores: 18,
    icon: "⚡",
    isActive: true
  },
  {
    id: 15,
    name: "Bengo",
    capital: "Caxito",
    image: "https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=1200&h=600&fit=crop",
    landmark: "Quedas do Dande",
    description: "Porta de entrada norte de Luanda",
    quote: "Bengo - Vizinho de Luanda, mesmo nível de serviço!",
    customers: "5.200+",
    satisfaction: 97,
    deliveryDays: "1-2",
    stores: 22,
    icon: "🌿",
    isActive: true
  },
  {
    id: 16,
    name: "Uíge",
    capital: "Uíge",
    image: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=1200&h=600&fit=crop",
    landmark: "Floresta do Uíge",
    description: "Florestas densas e cultura Bakongo",
    quote: "Uíge - Natureza pura, peças genuínas!",
    customers: "3.100+",
    satisfaction: 94,
    deliveryDays: "3-5",
    stores: 13,
    icon: "🌳",
    isActive: true
  },
  {
    id: 17,
    name: "Zaire",
    capital: "M'banza Kongo",
    image: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=1200&h=600&fit=crop",
    landmark: "Ruínas do Reino do Kongo",
    description: "Património Mundial da UNESCO",
    quote: "Histórico como o Reino do Kongo, moderno no serviço!",
    customers: "2.400+",
    satisfaction: 93,
    deliveryDays: "3-5",
    stores: 10,
    icon: "👑",
    isActive: true
  },
  {
    id: 18,
    name: "Bié",
    capital: "Kuito",
    image: "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=1200&h=600&fit=crop",
    landmark: "Planalto do Bié",
    description: "Terra fértil no coração de Angola",
    quote: "Bié - Do coração de Angola para o seu carro!",
    customers: "3.600+",
    satisfaction: 94,
    deliveryDays: "3-5",
    stores: 14,
    icon: "❤️",
    isActive: true
  },
  {
    id: 19,
    name: "Icolo e Bengo",
    capital: "Catete",
    image: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&h=600&fit=crop",
    landmark: "Vale do Bengo",
    description: "Nova província com grande potencial agrícola",
    quote: "Icolo e Bengo - Crescendo juntos com você!",
    customers: "1.800+",
    satisfaction: 95,
    deliveryDays: "1-3",
    stores: 8,
    icon: "🌱",
    isActive: true
  },
  {
    id: 20,
    name: "Cuanza",
    capital: "Dondo",
    image: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1200&h=600&fit=crop",
    landmark: "Rio Cuanza",
    description: "O maior rio de Angola",
    quote: "Fluindo qualidade como o Rio Cuanza!",
    customers: "2.200+",
    satisfaction: 94,
    deliveryDays: "2-4",
    stores: 9,
    icon: "🏞️",
    isActive: true
  },
  {
    id: 21,
    name: "Luanda Sul",
    capital: "Viana",
    image: "https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=1200&h=600&fit=crop",
    landmark: "Zona Industrial de Viana",
    description: "Centro industrial e comercial",
    quote: "Luanda Sul - Indústria e inovação ao seu serviço!",
    customers: "8.500+",
    satisfaction: 97,
    deliveryDays: "1-2",
    stores: 35,
    icon: "🏭",
    isActive: true
  }
];

// Car parts icons for overlay
const CAR_PARTS_ICONS = ["🔧", "⚙️", "🛞", "🔩", "🛠️", "🚗"];

const ProvinceHeroBanner = ({ onSearch }) => {
  const [provinces, setProvinces] = useState(DEFAULT_ANGOLA_PROVINCES);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [settings, setSettings] = useState({
    autoRotate: true,
    rotationInterval: 6000,
    showStats: true,
    showQuote: true
  });

  // Fetch province settings from backend
  useEffect(() => {
    const fetchProvinceSettings = async () => {
      try {
        const res = await axios.get(`${API}/api/public/province-settings`);
        if (res.data.provinces && res.data.provinces.length > 0) {
          setProvinces(res.data.provinces.filter(p => p.isActive));
        }
        if (res.data.settings) {
          setSettings(res.data.settings);
        }
      } catch (error) {
        // Use defaults if API fails
        console.log("Using default province settings");
      }
    };
    fetchProvinceSettings();
  }, []);

  const activeProvinces = provinces.filter(p => p.isActive);
  const currentProvince = activeProvinces[currentIndex] || activeProvinces[0];

  // Auto-advance carousel
  useEffect(() => {
    if (isPaused || !settings.autoRotate) return;
    
    const interval = setInterval(() => {
      setIsAnimating(true);
      setTimeout(() => {
        setCurrentIndex((prev) => (prev + 1) % activeProvinces.length);
        setIsAnimating(false);
      }, 500);
    }, settings.rotationInterval);

    return () => clearInterval(interval);
  }, [isPaused, settings.autoRotate, settings.rotationInterval, activeProvinces.length]);

  const goToSlide = useCallback((index) => {
    if (index === currentIndex) return;
    setIsAnimating(true);
    setTimeout(() => {
      setCurrentIndex(index);
      setIsAnimating(false);
    }, 300);
  }, [currentIndex]);

  const goNext = () => {
    goToSlide((currentIndex + 1) % activeProvinces.length);
  };

  const goPrev = () => {
    goToSlide((currentIndex - 1 + activeProvinces.length) % activeProvinces.length);
  };

  if (!currentProvince) return null;

  return (
    <section 
      className="relative w-full h-[500px] md:h-[600px] overflow-hidden"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Background Image with Overlay */}
      <div 
        className={`absolute inset-0 transition-all duration-700 ${isAnimating ? 'opacity-0 scale-105' : 'opacity-100 scale-100'}`}
        style={{
          backgroundImage: `url(${currentProvince.image})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
      >
        {/* Gradient Overlays */}
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/50 to-transparent"></div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30"></div>
      </div>

      {/* Floating Car Parts Animation */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {CAR_PARTS_ICONS.map((icon, idx) => (
          <div
            key={idx}
            className="absolute text-4xl opacity-20 animate-float"
            style={{
              left: `${15 + idx * 15}%`,
              top: `${20 + (idx % 3) * 25}%`,
              animationDelay: `${idx * 0.5}s`,
              animationDuration: `${4 + idx}s`
            }}
          >
            {icon}
          </div>
        ))}
      </div>

      {/* Content */}
      <div className="relative z-10 h-full max-w-7xl mx-auto px-4 flex items-center">
        <div className={`flex-1 transition-all duration-500 ${isAnimating ? 'opacity-0 translate-x-[-20px]' : 'opacity-100 translate-x-0'}`}>
          {/* Province Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-md rounded-full border border-white/20 mb-4">
            <span className="text-2xl">{currentProvince.icon}</span>
            <span className="text-white/80 text-sm font-medium">Província de Angola</span>
            <span className="px-2 py-0.5 bg-blue-500 rounded-full text-xs text-white">
              {currentIndex + 1}/{activeProvinces.length}
            </span>
          </div>

          {/* Province Name */}
          <h1 className="text-5xl md:text-7xl font-black text-white mb-2 tracking-tight">
            {currentProvince.name}
          </h1>
          
          {/* Capital & Landmark */}
          <div className="flex items-center gap-4 mb-4">
            <span className="text-white/60 text-lg">📍 {currentProvince.capital}</span>
            <span className="text-white/40">•</span>
            <span className="text-white/60 text-lg">{currentProvince.landmark}</span>
          </div>

          {/* Description */}
          <p className="text-xl text-white/70 mb-6 max-w-xl">
            {currentProvince.description}
          </p>

          {/* Car Part Image Overlay */}
          {currentProvince.part_image && (
            <div className={`absolute right-4 top-1/2 -translate-y-1/2 w-64 h-64 md:w-80 md:h-80 z-20 pointer-events-none transition-all duration-700 delay-300 ${isAnimating ? 'opacity-0 translate-x-[50px] rotate-12' : 'opacity-100 translate-x-0 rotate-0'}`}>
              <div className="relative w-full h-full animate-float-slow">
                <img 
                  src={currentProvince.part_image} 
                  alt="Peça Auto" 
                  className="w-full h-full object-contain drop-shadow-2xl filter brightness-110 contrast-110"
                />
                {/* Glow effect behind part */}
                <div className="absolute inset-0 bg-blue-500/20 blur-3xl rounded-full -z-10"></div>
              </div>
            </div>
          )}

          {/* Quote Card */}
          {settings.showQuote && (
            <div className="relative mb-6">
              <div className="bg-gradient-to-r from-blue-600/30 to-purple-600/30 backdrop-blur-md rounded-2xl p-5 border border-white/20 max-w-lg">
                <div className="flex items-start gap-3">
                  <span className="text-4xl">💬</span>
                  <div>
                    <p className="text-white text-lg font-medium italic">
                      "{currentProvince.quote}"
                    </p>
                    <div className="flex items-center gap-2 mt-3">
                      <div className="flex -space-x-2">
                        {[...Array(5)].map((_, i) => (
                          <div key={i} className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-purple-400 border-2 border-white/20 flex items-center justify-center text-xs">
                            😊
                          </div>
                        ))}
                      </div>
                      <span className="text-white/80 font-semibold ml-2">
                        {currentProvince.customers} clientes satisfeitos
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Car Parts Badge */}
              <div className="absolute -top-3 -right-3 w-16 h-16 bg-gradient-to-br from-amber-400 to-orange-500 rounded-2xl flex items-center justify-center shadow-lg transform rotate-12">
                <span className="text-3xl">🔧</span>
              </div>
            </div>
          )}

          {/* CTA Buttons */}
          <div className="flex flex-wrap gap-3">
            <Button 
              onClick={onSearch}
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-8 py-6 text-lg rounded-xl shadow-lg shadow-blue-500/25"
            >
              🔍 Procurar Peças em {currentProvince.name}
            </Button>
            <Button 
              variant="outline"
              className="border-white/30 text-white hover:bg-white/10 px-6 py-6 text-lg rounded-xl backdrop-blur-sm"
            >
              📦 Ver Lojas Locais
            </Button>
          </div>
        </div>

        {/* Right Side - Stats Card */}
        {settings.showStats && (
          <div className={`hidden lg:block transition-all duration-500 delay-200 ${isAnimating ? 'opacity-0 translate-x-[20px]' : 'opacity-100 translate-x-0'}`}>
            <div className="bg-white/10 backdrop-blur-xl rounded-3xl p-6 border border-white/20 w-80">
              <div className="text-center mb-4">
                <div className="w-20 h-20 mx-auto bg-gradient-to-br from-blue-500 to-purple-500 rounded-2xl flex items-center justify-center mb-3 shadow-lg">
                  <span className="text-4xl">{currentProvince.icon}</span>
                </div>
                <h3 className="text-white font-bold text-xl">{currentProvince.name}</h3>
                <p className="text-white/60 text-sm">{currentProvince.capital}</p>
              </div>
              
              <div className="space-y-3">
                <div className="flex justify-between items-center p-3 bg-white/5 rounded-xl">
                  <span className="text-white/70">Clientes Activos</span>
                  <span className="text-white font-bold">{currentProvince.customers}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-white/5 rounded-xl">
                  <span className="text-white/70">Satisfação</span>
                  <span className="text-green-400 font-bold">{currentProvince.satisfaction}%</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-white/5 rounded-xl">
                  <span className="text-white/70">Entrega Média</span>
                  <span className="text-blue-400 font-bold">{currentProvince.deliveryDays} dias</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-white/5 rounded-xl">
                  <span className="text-white/70">Lojas Parceiras</span>
                  <span className="text-purple-400 font-bold">{currentProvince.stores}+</span>
                </div>
              </div>

              {/* Mini car parts display */}
              <div className="mt-4 pt-4 border-t border-white/10">
                <p className="text-white/50 text-xs text-center mb-2">Peças Mais Vendidas</p>
                <div className="flex justify-center gap-2">
                  {["🛞", "⚙️", "🔩", "💡", "🔋"].map((part, i) => (
                    <div key={i} className="w-10 h-10 bg-white/10 rounded-lg flex items-center justify-center">
                      <span className="text-lg">{part}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Navigation Arrows */}
      <button
        onClick={goPrev}
        className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/10 backdrop-blur-sm rounded-full flex items-center justify-center text-white hover:bg-white/20 transition-all z-20 border border-white/20"
      >
        ←
      </button>
      <button
        onClick={goNext}
        className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/10 backdrop-blur-sm rounded-full flex items-center justify-center text-white hover:bg-white/20 transition-all z-20 border border-white/20"
      >
        →
      </button>

      {/* Province Indicators */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20">
        <div className="flex items-center gap-1 bg-black/30 backdrop-blur-md rounded-full px-4 py-2">
          {activeProvinces.map((province, idx) => (
            <button
              key={province.id}
              onClick={() => goToSlide(idx)}
              className={`transition-all duration-300 rounded-full ${
                idx === currentIndex 
                  ? 'w-8 h-2 bg-white' 
                  : 'w-2 h-2 bg-white/40 hover:bg-white/60'
              }`}
              title={province.name}
            />
          ))}
        </div>
      </div>

      {/* Province Quick Select */}
      <div className="absolute bottom-20 left-1/2 -translate-x-1/2 z-20 hidden md:block">
        <div className="flex items-center gap-2 bg-black/20 backdrop-blur-md rounded-full px-3 py-1">
          <span className="text-white/60 text-xs">Ir para:</span>
          <select
            value={currentIndex}
            onChange={(e) => goToSlide(parseInt(e.target.value))}
            className="bg-transparent text-white text-sm border-none outline-none cursor-pointer"
          >
            {activeProvinces.map((province, idx) => (
              <option key={province.id} value={idx} className="bg-slate-800">
                {province.icon} {province.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Floating Animation Styles */}
      <style jsx>{`
        @keyframes float {
          0%, 100% { transform: translateY(0) rotate(0deg); }
          50% { transform: translateY(-20px) rotate(10deg); }
        .animate-float-slow {
          animation: float 6s ease-in-out infinite;
        }
        }
        .animate-float {
          animation: float 4s ease-in-out infinite;
        }
      `}</style>
    </section>
  );
};

export { DEFAULT_ANGOLA_PROVINCES };
export default ProvinceHeroBanner;
