import { useState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

// ... (ANGOLA_CAR_BRANDS remains same) ...
export const ANGOLA_CAR_BRANDS = {
  passenger: [
    { name: "Toyota", logo: "🚗", country: "Japão", popular: true },
    { name: "Honda", logo: "🚗", country: "Japão", popular: true },
    { name: "Nissan", logo: "🚗", country: "Japão", popular: true },
    { name: "Hyundai", logo: "🚗", country: "Coreia do Sul", popular: true },
    { name: "Kia", logo: "🚗", country: "Coreia do Sul", popular: true },
    { name: "Mercedes-Benz", logo: "⭐", country: "Alemanha", popular: true },
    { name: "BMW", logo: "🔵", country: "Alemanha", popular: true },
    { name: "Audi", logo: "⚫", country: "Alemanha", popular: true },
    { name: "Volkswagen", logo: "🔷", country: "Alemanha", popular: true },
    { name: "Ford", logo: "🔵", country: "EUA", popular: true },
    { name: "Chevrolet", logo: "➕", country: "EUA", popular: true },
    { name: "Mitsubishi", logo: "💎", country: "Japão", popular: true },
    { name: "Peugeot", logo: "🦁", country: "França", popular: true },
    { name: "Renault", logo: "💛", country: "França", popular: true },
    { name: "Jeep", logo: "🟢", country: "EUA", popular: true },
    { name: "Land Rover", logo: "🟢", country: "Reino Unido", popular: true },
    { name: "Chery", logo: "🔴", country: "China", popular: true },
    { name: "Geely", logo: "🔵", country: "China", popular: true },
    { name: "BYD", logo: "🔵", country: "China", popular: true },
    { name: "JAC", logo: "🔵", country: "China", popular: true },
  ],
  trucks: [
    { name: "Volvo Trucks", logo: "🚛", country: "Suécia", popular: true },
    { name: "Scania", logo: "🚛", country: "Suécia", popular: true },
    { name: "MAN", logo: "🚛", country: "Alemanha", popular: true },
    { name: "Iveco", logo: "🚛", country: "Itália", popular: true },
    { name: "Mercedes-Benz Trucks", logo: "🚛", country: "Alemanha", popular: true },
    { name: "Hino", logo: "🚛", country: "Japão", popular: true },
    { name: "Isuzu Trucks", logo: "🚛", country: "Japão", popular: true },
    { name: "Mitsubishi Fuso", logo: "🚛", country: "Japão", popular: true },
    { name: "Dongfeng", logo: "🚛", country: "China", popular: true },
    { name: "Sinotruk", logo: "🚛", country: "China", popular: true },
    { name: "Foton", logo: "🚛", country: "China", popular: true },
  ],
  commercial: [
    { name: "Mercedes Sprinter", logo: "🚐", country: "Alemanha", popular: true },
    { name: "Ford Transit", logo: "🚐", country: "EUA", popular: true },
    { name: "Volkswagen Transporter", logo: "🚐", country: "Alemanha", popular: true },
    { name: "Renault Master", logo: "🚐", country: "França", popular: true },
    { name: "Fiat Ducato", logo: "🚐", country: "Itália", popular: true },
    { name: "Iveco Daily", logo: "🚐", country: "Itália", popular: true },
    { name: "Toyota Hiace", logo: "🚐", country: "Japão", popular: true },
    { name: "JAC Sunray", logo: "🚐", country: "China", popular: true },
    { name: "Foton View", logo: "🚐", country: "China", popular: true },
    { name: "King Long", logo: "🚐", country: "China", popular: true },
  ],
  pickups: [
    { name: "Toyota Hilux", logo: "🛻", country: "Japão", popular: true },
    { name: "Ford Ranger", logo: "🛻", country: "EUA", popular: true },
    { name: "Nissan Navara", logo: "🛻", country: "Japão", popular: true },
    { name: "Mitsubishi L200", logo: "🛻", country: "Japão", popular: true },
    { name: "Isuzu D-Max", logo: "🛻", country: "Japão", popular: true },
    { name: "Volkswagen Amarok", logo: "🛻", country: "Alemanha", popular: true },
    { name: "Great Wall Wingle", logo: "🛻", country: "China", popular: true },
    { name: "JAC T6", logo: "🛻", country: "China", popular: true },
  ]
};

export const ALL_BRANDS = [
  ...ANGOLA_CAR_BRANDS.passenger,
  ...ANGOLA_CAR_BRANDS.trucks,
  ...ANGOLA_CAR_BRANDS.commercial,
  ...ANGOLA_CAR_BRANDS.pickups
];

// Updated CAR_PARTS_LIST with Real Images
export const CAR_PARTS_LIST = [
  // Motor & Transmissão
  { id: "motor_completo", name: "Motor Completo", category: "Motor", image: "https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?w=200&h=200&fit=crop", popular: true },
  { id: "bloco_motor", name: "Bloco do Motor", category: "Motor", image: "https://images.unsplash.com/photo-1580273916550-e323be2ae537?w=200&h=200&fit=crop", popular: false },
  { id: "cabeca_motor", name: "Cabeça do Motor", category: "Motor", image: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=200&h=200&fit=crop", popular: true },
  { id: "pistao", name: "Pistão", category: "Motor", image: "https://images.unsplash.com/photo-1517524008697-84bbe3c3fd98?w=200&h=200&fit=crop", popular: true },
  { id: "correia_dentada", name: "Correia Dentada", category: "Motor", image: "https://images.unsplash.com/photo-1580273916550-e323be2ae537?w=200&h=200&fit=crop", popular: true },
  { id: "filtro_oleo", name: "Filtro de Óleo", category: "Motor", image: "https://images.unsplash.com/photo-1635784063388-1ff609e77f9c?w=200&h=200&fit=crop", popular: true },
  { id: "filtro_ar", name: "Filtro de Ar", category: "Motor", image: "https://images.unsplash.com/photo-1635784063388-1ff609e77f9c?w=200&h=200&fit=crop", popular: true },
  { id: "velas_ignicao", name: "Velas de Ignição", category: "Motor", image: "https://images.unsplash.com/photo-1517524008697-84bbe3c3fd98?w=200&h=200&fit=crop", popular: true },
  { id: "bomba_combustivel", name: "Bomba de Combustível", category: "Motor", image: "https://images.unsplash.com/photo-1635784063388-1ff609e77f9c?w=200&h=200&fit=crop", popular: true },
  
  // Travagem
  { id: "disco_travao", name: "Disco de Travão", category: "Travagem", image: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=200&h=200&fit=crop", popular: true },
  { id: "pastilhas_travao", name: "Pastilhas de Travão", category: "Travagem", image: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=200&h=200&fit=crop", popular: true },
  { id: "pinca_travao", name: "Pinça de Travão", category: "Travagem", image: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=200&h=200&fit=crop", popular: true },
  { id: "fluido_travao", name: "Fluido de Travão", category: "Travagem", image: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=200&h=200&fit=crop", popular: true },
  
  // Suspensão
  { id: "amortecedor", name: "Amortecedor", category: "Suspensao", image: "https://images.unsplash.com/photo-1600712242805-5f78671b24da?w=200&h=200&fit=crop", popular: true },
  { id: "mola_suspensao", name: "Mola de Suspensão", category: "Suspensao", image: "https://images.unsplash.com/photo-1600712242805-5f78671b24da?w=200&h=200&fit=crop", popular: true },
  { id: "braco_suspensao", name: "Braço de Suspensão", category: "Suspensao", image: "https://images.unsplash.com/photo-1600712242805-5f78671b24da?w=200&h=200&fit=crop", popular: true },
  
  // Elétrico
  { id: "bateria", name: "Bateria", category: "Eletrico", image: "https://images.unsplash.com/photo-1620288627223-53302f4e8c74?w=200&h=200&fit=crop", popular: true },
  { id: "alternador", name: "Alternador", category: "Eletrico", image: "https://images.unsplash.com/photo-1620288627223-53302f4e8c74?w=200&h=200&fit=crop", popular: true },
  { id: "farol_dianteiro", name: "Farol Dianteiro", category: "Eletrico", image: "https://images.unsplash.com/photo-1487754180451-c456f719a1fc?w=200&h=200&fit=crop", popular: true },
  
  // Arrefecimento
  { id: "radiador", name: "Radiador", category: "Arrefecimento", image: "https://images.unsplash.com/photo-1487754180451-c456f719a1fc?w=200&h=200&fit=crop", popular: true },
  { id: "bomba_agua", name: "Bomba de Água", category: "Arrefecimento", image: "https://images.unsplash.com/photo-1487754180451-c456f719a1fc?w=200&h=200&fit=crop", popular: true },
  
  // Carroçaria
  { id: "parachoque_dianteiro", name: "Pára-choque", category: "Carrocaria", image: "https://images.unsplash.com/photo-1544636331-e26879cd4d9b?w=200&h=200&fit=crop", popular: true },
  { id: "espelho_retrovisor", name: "Espelho Retrovisor", category: "Carrocaria", image: "https://images.unsplash.com/photo-1544636331-e26879cd4d9b?w=200&h=200&fit=crop", popular: true },
  
  // Rodas
  { id: "pneu", name: "Pneu", category: "Rodas", image: "https://images.unsplash.com/photo-1580273916550-e323be2ae537?w=200&h=200&fit=crop", popular: true },
  { id: "jante", name: "Jante", category: "Rodas", image: "https://images.unsplash.com/photo-1580273916550-e323be2ae537?w=200&h=200&fit=crop", popular: true },
  
  // Escape
  { id: "catalisador", name: "Catalisador", category: "Escape", image: "https://images.unsplash.com/photo-1613214177522-fe76754bb1ed?w=200&h=200&fit=crop", popular: true },
  { id: "silenciador", name: "Silenciador", category: "Escape", image: "https://images.unsplash.com/photo-1613214177522-fe76754bb1ed?w=200&h=200&fit=crop", popular: true },
  
  // AC
  { id: "compressor_ac", name: "Compressor de AC", category: "AC", image: "https://images.unsplash.com/photo-1635784063388-1ff609e77f9c?w=200&h=200&fit=crop", popular: true },
];

// ... (Rest of file same as before but updated CAR_IMAGES) ...
const CAR_COMPONENTS = {
  Motor: { x: 15, y: 30, scale: 1.2, label: "Motor" },
  Travagem: { x: 85, y: 70, scale: 1.1, label: "Travões" },
  Suspensao: { x: 20, y: 75, scale: 1.1, label: "Suspensão" },
  Eletrico: { x: 50, y: 25, scale: 1.0, label: "Elétrico" },
  Arrefecimento: { x: 25, y: 40, scale: 1.1, label: "Arrefecimento" },
  Carrocaria: { x: 50, y: 50, scale: 0.9, label: "Carroçaria" },
  Interior: { x: 50, y: 45, scale: 1.0, label: "Interior" },
  Rodas: { x: 75, y: 75, scale: 1.1, label: "Rodas" },
  Escape: { x: 80, y: 55, scale: 1.0, label: "Escape" },
  AC: { x: 35, y: 35, scale: 1.0, label: "AC" },
};

const CAR_IMAGES = {
  sedan: "https://images.unsplash.com/photo-1555215695-3004980ad54e?w=800&h=500&fit=crop",
  suv: "https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?w=800&h=500&fit=crop",
  pickup: "https://images.unsplash.com/photo-1559416523-140ddc3d238c?w=800&h=500&fit=crop",
  truck: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=800&h=500&fit=crop",
  van: "https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=800&h=500&fit=crop",
  default: "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=800&h=500&fit=crop",
};

const Live3DStage = ({ 
  selectedBrand = "Toyota", 
  selectedModel = "Corolla",
  selectedCategory = null,
  vehicleType = "sedan",
  onClose,
  embedded = false 
}) => {
  const [rotation, setRotation] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [highlightedComponent, setHighlightedComponent] = useState(null);
  const [isPaused, setIsPaused] = useState(false);
  const stageRef = useRef(null);

  useEffect(() => {
    if (isPaused) return;
    const interval = setInterval(() => {
      setRotation(prev => (prev + 0.5) % 360);
    }, 50);
    return () => clearInterval(interval);
  }, [isPaused]);

  useEffect(() => {
    if (selectedCategory && CAR_COMPONENTS[selectedCategory]) {
      setHighlightedComponent(selectedCategory);
      setZoom(CAR_COMPONENTS[selectedCategory].scale);
      setIsPaused(true);
      const timeout = setTimeout(() => {
        setIsPaused(false);
        setHighlightedComponent(null);
        setZoom(1);
      }, 5000);
      return () => clearTimeout(timeout);
    }
  }, [selectedCategory]);

  const carImage = CAR_IMAGES[vehicleType] || CAR_IMAGES.default;
  const component = highlightedComponent ? CAR_COMPONENTS[highlightedComponent] : null;

  // Render Logic: Embedded vs Fixed
  const containerStyle = embedded ? 
    "w-full h-full rounded-2xl overflow-hidden shadow-xl border border-white/20 relative" :
    "fixed bottom-4 right-4 w-80 h-64 z-40 rounded-2xl overflow-hidden shadow-2xl border border-white/20";

  return (
    <div 
      ref={stageRef}
      className={containerStyle}
      style={{
        background: 'linear-gradient(135deg, rgba(15,23,42,0.95) 0%, rgba(30,41,59,0.95) 100%)',
        backdropFilter: 'blur(20px)',
      }}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => !highlightedComponent && setIsPaused(false)}
    >
      <div className="absolute top-0 left-0 right-0 z-20 p-3 bg-gradient-to-b from-black/60 to-transparent">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center">
              <span className="text-lg">🚗</span>
            </div>
            <div>
              <p className="text-white font-bold text-sm">{selectedBrand}</p>
              <p className="text-white/60 text-xs">{selectedModel}</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setIsPaused(!isPaused)}
              className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white text-xs"
            >
              {isPaused ? '▶' : '⏸'}
            </button>
            {!embedded && (
              <button
                onClick={onClose}
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-red-500/50 flex items-center justify-center text-white text-xs"
              >
                ✕
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="relative w-full h-full flex items-center justify-center perspective-1000">
        <div 
          className="relative transition-all duration-500"
          style={{
            transform: `rotateY(${rotation}deg) scale(${zoom})`,
            transformStyle: 'preserve-3d',
          }}
        >
          <img
            src={carImage}
            alt={`${selectedBrand} ${selectedModel}`}
            className="w-64 h-40 object-cover rounded-xl shadow-lg"
            style={{
              filter: highlightedComponent ? 'brightness(0.6)' : 'brightness(1)',
              transition: 'filter 0.3s ease',
            }}
          />
          
          {component && (
            <div 
              className="absolute w-16 h-16 rounded-full animate-ping"
              style={{
                left: `${component.x}%`,
                top: `${component.y}%`,
                transform: 'translate(-50%, -50%)',
                background: 'radial-gradient(circle, rgba(59,130,246,0.6) 0%, rgba(59,130,246,0) 70%)',
              }}
            />
          )}
          
          {component && (
            <div 
              className="absolute px-3 py-1 bg-blue-500 text-white text-xs font-bold rounded-full shadow-lg animate-bounce"
              style={{
                left: `${component.x}%`,
                top: `${component.y - 15}%`,
                transform: 'translate(-50%, -50%)',
              }}
            >
              {component.label}
            </div>
          )}
        </div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 z-20 p-3 bg-gradient-to-t from-black/60 to-transparent">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-white/60 text-xs">Vista 3D</span>
            {highlightedComponent && (
              <span className="px-2 py-0.5 bg-blue-500/30 text-blue-300 text-xs rounded-full">
                🔍 {CAR_COMPONENTS[highlightedComponent]?.label}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setZoom(z => Math.min(z + 0.2, 1.5))}
              className="w-6 h-6 rounded bg-white/10 hover:bg-white/20 text-white text-xs"
            >
              +
            </button>
            <button
              onClick={() => setZoom(z => Math.max(z - 0.2, 0.8))}
              className="w-6 h-6 rounded bg-white/10 hover:bg-white/20 text-white text-xs"
            >
              -
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const SearchablePartsList = ({ onSelectPart, selectedCategory }) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [showAll, setShowAll] = useState(false);

  const filteredParts = CAR_PARTS_LIST.filter(part => {
    const matchesSearch = part.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          part.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = !selectedCategory || part.category === selectedCategory;
    return matchesSearch && (showAll || matchesCategory);
  });

  const popularParts = CAR_PARTS_LIST.filter(p => p.popular);
  const displayParts = searchQuery ? filteredParts : (showAll ? filteredParts : popularParts.slice(0, 20));

  return (
    <div className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-xl font-bold text-white">🔍 Pesquisar Peças</h3>
          <p className="text-white/50 text-sm">Encontre a peça pelo nome</p>
        </div>
        <span className="px-3 py-1 bg-blue-500/20 text-blue-300 rounded-full text-sm">
          {CAR_PARTS_LIST.length} peças
        </span>
      </div>

      <div className="relative mb-4">
        <Input
          type="text"
          placeholder="Digite o nome da peça... (ex: filtro, amortecedor, pastilhas)"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 py-3 bg-white/10 border-white/20 text-white placeholder:text-white/40 rounded-xl"
        />
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40">🔍</span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 max-h-[400px] overflow-y-auto custom-scrollbar pr-2">
        {displayParts.map((part) => (
          <button
            key={part.id}
            onClick={() => onSelectPart && onSelectPart(part)}
            className="group relative p-2 bg-white/5 hover:bg-white/10 rounded-xl border border-white/10 hover:border-blue-500/50 transition-all duration-300 text-left overflow-hidden h-28"
          >
            <img 
              src={part.image || "https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?w=200&h=200&fit=crop"} 
              alt={part.name}
              className="absolute inset-0 w-full h-full object-cover opacity-50 group-hover:opacity-70 transition-opacity"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent"></div>
            <div className="absolute bottom-2 left-2 right-2">
              <span className="text-[10px] px-1.5 py-0.5 bg-blue-600/80 rounded text-white mb-1 inline-block">
                {part.category}
              </span>
              <p className="text-white text-xs font-bold line-clamp-2 leading-tight shadow-sm">
                {part.name}
              </p>
            </div>
          </button>
        ))}
      </div>

      {!showAll && !searchQuery && (
        <div className="mt-4 text-center">
          <Button
            variant="outline"
            onClick={() => setShowAll(true)}
            className="border-white/20 text-white/70 hover:bg-white/10"
          >
            Ver todas as {CAR_PARTS_LIST.length} peças →
          </Button>
        </div>
      )}
    </div>
  );
};

export default Live3DStage;