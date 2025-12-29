import { useState, useEffect, useRef } from "react";

// Cinematic 3D Car Stage with brand-specific high-quality images
const CAR_BRAND_3D_ASSETS = {
  // Premium Brands
  "Toyota": {
    images: {
      sedan: "https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=800&h=500&fit=crop",
      suv: "https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?w=800&h=500&fit=crop",
      pickup: "https://images.unsplash.com/photo-1559416523-140ddc3d238c?w=800&h=500&fit=crop",
      default: "https://images.unsplash.com/photo-1559416523-140ddc3d238c?w=800&h=500&fit=crop"
    },
    color: "from-red-600 to-red-800",
    accent: "#EB0A1E",
    tagline: "Let's Go Places"
  },
  "Honda": {
    images: {
      sedan: "https://images.unsplash.com/photo-1606611013016-969c19ba27bb?w=800&h=500&fit=crop",
      suv: "https://images.unsplash.com/photo-1568844293986-8c1a5d8c5f1b?w=800&h=500&fit=crop",
      default: "https://images.unsplash.com/photo-1606611013016-969c19ba27bb?w=800&h=500&fit=crop"
    },
    color: "from-gray-700 to-gray-900",
    accent: "#CC0000",
    tagline: "The Power of Dreams"
  },
  "BMW": {
    images: {
      sedan: "https://images.unsplash.com/photo-1555215695-3004980ad54e?w=800&h=500&fit=crop",
      suv: "https://images.unsplash.com/photo-1617531653332-bd46c24f2068?w=800&h=500&fit=crop",
      default: "https://images.unsplash.com/photo-1555215695-3004980ad54e?w=800&h=500&fit=crop"
    },
    color: "from-blue-600 to-blue-900",
    accent: "#0066B1",
    tagline: "The Ultimate Driving Machine"
  },
  "Mercedes-Benz": {
    images: {
      sedan: "https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?w=800&h=500&fit=crop",
      suv: "https://images.unsplash.com/photo-1609521263047-f8f205293f24?w=800&h=500&fit=crop",
      van: "https://images.unsplash.com/photo-1583121274602-3e2820c69888?w=800&h=500&fit=crop",
      truck: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=800&h=500&fit=crop",
      default: "https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?w=800&h=500&fit=crop"
    },
    color: "from-gray-800 to-black",
    accent: "#00ADEF",
    tagline: "The Best or Nothing"
  },
  "Audi": {
    images: {
      sedan: "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=800&h=500&fit=crop",
      suv: "https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?w=800&h=500&fit=crop",
      default: "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=800&h=500&fit=crop"
    },
    color: "from-gray-700 to-gray-900",
    accent: "#BB0A30",
    tagline: "Vorsprung durch Technik"
  },
  "Volkswagen": {
    images: {
      sedan: "https://images.unsplash.com/photo-1627454820516-dc767bcfd509?w=800&h=500&fit=crop",
      suv: "https://images.unsplash.com/photo-1609521263047-f8f205293f24?w=800&h=500&fit=crop",
      van: "https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=800&h=500&fit=crop",
      default: "https://images.unsplash.com/photo-1627454820516-dc767bcfd509?w=800&h=500&fit=crop"
    },
    color: "from-blue-700 to-blue-900",
    accent: "#001E50",
    tagline: "Das Auto"
  },
  "Ford": {
    images: {
      sedan: "https://images.unsplash.com/photo-1612825173281-9a193378527e?w=800&h=500&fit=crop",
      pickup: "https://images.unsplash.com/photo-1590656364826-5f13d5e3c0b2?w=800&h=500&fit=crop",
      suv: "https://images.unsplash.com/photo-1606016159991-dfe4f2746ad5?w=800&h=500&fit=crop",
      van: "https://images.unsplash.com/photo-1583121274602-3e2820c69888?w=800&h=500&fit=crop",
      default: "https://images.unsplash.com/photo-1612825173281-9a193378527e?w=800&h=500&fit=crop"
    },
    color: "from-blue-600 to-blue-800",
    accent: "#003478",
    tagline: "Built Ford Tough"
  },
  "Nissan": {
    images: {
      sedan: "https://images.unsplash.com/photo-1609521263047-f8f205293f24?w=800&h=500&fit=crop",
      suv: "https://images.unsplash.com/photo-1619767886558-efdc259cde1a?w=800&h=500&fit=crop",
      pickup: "https://images.unsplash.com/photo-1559416523-140ddc3d238c?w=800&h=500&fit=crop",
      default: "https://images.unsplash.com/photo-1609521263047-f8f205293f24?w=800&h=500&fit=crop"
    },
    color: "from-red-600 to-red-800",
    accent: "#C3002F",
    tagline: "Innovation that Excites"
  },
  "Hyundai": {
    images: {
      sedan: "https://images.unsplash.com/photo-1629897048514-3dd7414fe72a?w=800&h=500&fit=crop",
      suv: "https://images.unsplash.com/photo-1619767886558-efdc259cde1a?w=800&h=500&fit=crop",
      default: "https://images.unsplash.com/photo-1629897048514-3dd7414fe72a?w=800&h=500&fit=crop"
    },
    color: "from-blue-500 to-blue-700",
    accent: "#002C5F",
    tagline: "New Thinking. New Possibilities."
  },
  "Kia": {
    images: {
      sedan: "https://images.unsplash.com/photo-1619767886558-efdc259cde1a?w=800&h=500&fit=crop",
      suv: "https://images.unsplash.com/photo-1606016159991-dfe4f2746ad5?w=800&h=500&fit=crop",
      default: "https://images.unsplash.com/photo-1619767886558-efdc259cde1a?w=800&h=500&fit=crop"
    },
    color: "from-red-500 to-red-700",
    accent: "#05141F",
    tagline: "Movement that Inspires"
  },
  // Trucks
  "Volvo Trucks": {
    images: {
      truck: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=800&h=500&fit=crop",
      default: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=800&h=500&fit=crop"
    },
    color: "from-blue-800 to-blue-950",
    accent: "#003057",
    tagline: "Driving Progress"
  },
  "Scania": {
    images: {
      truck: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=800&h=500&fit=crop",
      default: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=800&h=500&fit=crop"
    },
    color: "from-red-700 to-red-900",
    accent: "#D6001C",
    tagline: "King of the Road"
  },
  "MAN": {
    images: {
      truck: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=800&h=500&fit=crop",
      default: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=800&h=500&fit=crop"
    },
    color: "from-yellow-600 to-yellow-800",
    accent: "#E40521",
    tagline: "Efficiency Wins"
  },
  "Iveco": {
    images: {
      truck: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=800&h=500&fit=crop",
      van: "https://images.unsplash.com/photo-1583121274602-3e2820c69888?w=800&h=500&fit=crop",
      default: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=800&h=500&fit=crop"
    },
    color: "from-blue-600 to-blue-800",
    accent: "#00529B",
    tagline: "The New Daily"
  },
  // Default for unlisted brands
  "default": {
    images: {
      sedan: "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=800&h=500&fit=crop",
      suv: "https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?w=800&h=500&fit=crop",
      pickup: "https://images.unsplash.com/photo-1559416523-140ddc3d238c?w=800&h=500&fit=crop",
      truck: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=800&h=500&fit=crop",
      van: "https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=800&h=500&fit=crop",
      default: "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=800&h=500&fit=crop"
    },
    color: "from-slate-700 to-slate-900",
    accent: "#3B82F6",
    tagline: "Quality Parts"
  }
};

// 3D coordinate mapping for car components
export const CAR_3D_COORDINATES = {
  Motor: { x: 18, y: 35, z: 0, rotateY: -15, scale: 1.3, hotspotSize: 60 },
  Travagem: { x: 80, y: 72, z: 10, rotateY: 15, scale: 1.2, hotspotSize: 50 },
  Suspensao: { x: 22, y: 78, z: 5, rotateY: -10, scale: 1.15, hotspotSize: 55 },
  Eletrico: { x: 45, y: 28, z: 0, rotateY: 0, scale: 1.1, hotspotSize: 45 },
  Arrefecimento: { x: 25, y: 42, z: 0, rotateY: -12, scale: 1.2, hotspotSize: 50 },
  Carrocaria: { x: 50, y: 50, z: 0, rotateY: 0, scale: 0.95, hotspotSize: 80 },
  Interior: { x: 50, y: 45, z: 0, rotateY: 5, scale: 1.05, hotspotSize: 60 },
  Rodas: { x: 75, y: 80, z: 8, rotateY: 10, scale: 1.2, hotspotSize: 55 },
  Escape: { x: 85, y: 58, z: 5, rotateY: 20, scale: 1.1, hotspotSize: 45 },
  AC: { x: 35, y: 38, z: 0, rotateY: -8, scale: 1.1, hotspotSize: 40 },
  Filtros: { x: 28, y: 32, z: 0, rotateY: -10, scale: 1.1, hotspotSize: 35 },
  Transmissao: { x: 50, y: 65, z: 0, rotateY: 0, scale: 1.15, hotspotSize: 50 }
};

// Cinematic 3D Stage Component
const Cinematic3DStage = ({
  selectedBrand = "Toyota",
  selectedModel = "Corolla",
  selectedCategory = null,
  vehicleType = "sedan",
  onClose,
  onCategorySelect,
  isFullscreen = false
}) => {
  const [rotation, setRotation] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [isPaused, setIsPaused] = useState(false);
  const [showHotspots, setShowHotspots] = useState(true);
  const [activeHotspot, setActiveHotspot] = useState(null);
  const [cameraAngle, setCameraAngle] = useState({ x: 0, y: 0 });
  const stageRef = useRef(null);
  const dragRef = useRef({ isDragging: false, startX: 0, startY: 0 });

  // Get brand-specific assets
  const brandAssets = CAR_BRAND_3D_ASSETS[selectedBrand] || CAR_BRAND_3D_ASSETS["default"];
  const carImage = brandAssets.images[vehicleType] || brandAssets.images.default;
  const brandColor = brandAssets.color;
  const brandAccent = brandAssets.accent;
  const brandTagline = brandAssets.tagline;

  // Auto-rotate effect
  useEffect(() => {
    if (isPaused || isFullscreen) return;
    const interval = setInterval(() => {
      setRotation(prev => (prev + 0.3) % 360);
    }, 50);
    return () => clearInterval(interval);
  }, [isPaused, isFullscreen]);

  // Category focus effect
  useEffect(() => {
    if (selectedCategory && CAR_3D_COORDINATES[selectedCategory]) {
      const coords = CAR_3D_COORDINATES[selectedCategory];
      setActiveHotspot(selectedCategory);
      setZoom(coords.scale);
      setCameraAngle({ x: coords.rotateY, y: 0 });
      setIsPaused(true);

      const timeout = setTimeout(() => {
        setIsPaused(false);
        setActiveHotspot(null);
        setZoom(1);
        setCameraAngle({ x: 0, y: 0 });
      }, 4000);

      return () => clearTimeout(timeout);
    }
  }, [selectedCategory]);

  // Mouse drag for manual rotation
  const handleMouseDown = (e) => {
    dragRef.current = { isDragging: true, startX: e.clientX, startY: e.clientY };
    setIsPaused(true);
  };

  const handleMouseMove = (e) => {
    if (!dragRef.current.isDragging) return;
    const deltaX = e.clientX - dragRef.current.startX;
    setRotation(prev => prev + deltaX * 0.5);
    dragRef.current.startX = e.clientX;
  };

  const handleMouseUp = () => {
    dragRef.current.isDragging = false;
  };

  const containerClass = isFullscreen 
    ? "fixed inset-0 z-50 bg-black" 
    : "fixed bottom-4 right-4 w-96 h-72 z-40 rounded-2xl overflow-hidden shadow-2xl border border-white/20";

  return (
    <div
      ref={stageRef}
      className={containerClass}
      style={{
        background: `linear-gradient(135deg, rgba(15,23,42,0.98) 0%, rgba(30,41,59,0.98) 100%)`,
        backdropFilter: 'blur(20px)',
      }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {/* Cinematic Background Effects */}
      <div className="absolute inset-0 overflow-hidden">
        {/* Gradient Orbs */}
        <div 
          className="absolute w-64 h-64 rounded-full opacity-30 blur-3xl animate-pulse"
          style={{ 
            background: `radial-gradient(circle, ${brandAccent}40 0%, transparent 70%)`,
            top: '-20%',
            left: '-10%',
          }}
        />
        <div 
          className="absolute w-48 h-48 rounded-full opacity-20 blur-2xl animate-pulse"
          style={{ 
            background: `radial-gradient(circle, ${brandAccent}30 0%, transparent 70%)`,
            bottom: '-10%',
            right: '-5%',
            animationDelay: '1s'
          }}
        />
        {/* Grid Floor Effect */}
        <div 
          className="absolute bottom-0 left-0 right-0 h-1/3 opacity-20"
          style={{
            background: 'linear-gradient(transparent, rgba(59,130,246,0.1))',
            backgroundImage: `
              linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px),
              linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px)
            `,
            backgroundSize: '40px 40px',
            transform: 'perspective(500px) rotateX(60deg)',
            transformOrigin: 'bottom'
          }}
        />
      </div>

      {/* Header */}
      <div className="absolute top-0 left-0 right-0 z-20 p-4 bg-gradient-to-b from-black/80 to-transparent">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div 
              className={`w-10 h-10 rounded-xl bg-gradient-to-br ${brandColor} flex items-center justify-center shadow-lg`}
              style={{ boxShadow: `0 4px 20px ${brandAccent}40` }}
            >
              <span className="text-white text-lg font-bold">
                {selectedBrand.charAt(0)}
              </span>
            </div>
            <div>
              <h3 className="text-white font-bold text-sm">{selectedBrand}</h3>
              <p className="text-white/50 text-xs">{selectedModel}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowHotspots(!showHotspots)}
              className={`w-8 h-8 rounded-full flex items-center justify-center text-xs transition-all ${
                showHotspots ? 'bg-blue-500 text-white' : 'bg-white/10 text-white/60'
              }`}
              title="Toggle Hotspots"
            >
              📍
            </button>
            <button
              onClick={() => setIsPaused(!isPaused)}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white text-xs"
            >
              {isPaused ? '▶' : '⏸'}
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-red-500/50 flex items-center justify-center text-white text-xs"
            >
              ✕
            </button>
          </div>
        </div>
        {/* Brand Tagline */}
        <p className="text-white/40 text-xs mt-1 italic">{brandTagline}</p>
      </div>

      {/* 3D Car Display */}
      <div className="absolute inset-0 flex items-center justify-center perspective-1000 pt-16 pb-20">
        <div
          className="relative transition-all duration-500 ease-out cursor-grab active:cursor-grabbing"
          style={{
            transform: `
              perspective(1000px)
              rotateY(${rotation + cameraAngle.x}deg)
              rotateX(${cameraAngle.y}deg)
              scale(${zoom})
            `,
            transformStyle: 'preserve-3d',
          }}
        >
          {/* Car Image with Shadow */}
          <div className="relative">
            <img
              src={carImage}
              alt={`${selectedBrand} ${selectedModel}`}
              className="w-72 h-44 object-cover rounded-xl"
              style={{
                filter: activeHotspot ? 'brightness(0.5) saturate(1.2)' : 'brightness(1) saturate(1.1)',
                transition: 'filter 0.5s ease',
              }}
              draggable="false"
            />
            {/* Car Shadow */}
            <div 
              className="absolute -bottom-4 left-1/2 -translate-x-1/2 w-56 h-8 rounded-full blur-xl opacity-50"
              style={{ background: `radial-gradient(ellipse, ${brandAccent}60, transparent)` }}
            />
          </div>

          {/* Interactive Hotspots */}
          {showHotspots && Object.entries(CAR_3D_COORDINATES).slice(0, 6).map(([category, coords]) => (
            <button
              key={category}
              onClick={() => onCategorySelect && onCategorySelect(category)}
              className={`absolute w-6 h-6 rounded-full transition-all duration-300 ${
                activeHotspot === category
                  ? 'bg-blue-500 scale-150 animate-ping'
                  : 'bg-white/20 hover:bg-blue-500/50 hover:scale-125'
              }`}
              style={{
                left: `${coords.x}%`,
                top: `${coords.y}%`,
                transform: 'translate(-50%, -50%)',
                boxShadow: activeHotspot === category ? `0 0 20px ${brandAccent}` : 'none'
              }}
              title={category}
            >
              {activeHotspot === category && (
                <span className="absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-1 bg-blue-500 text-white text-xs rounded whitespace-nowrap">
                  {category}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="absolute bottom-0 left-0 right-0 z-20 p-4 bg-gradient-to-t from-black/80 to-transparent">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-white/50 text-xs">Vista 3D</span>
            {activeHotspot && (
              <span 
                className="px-2 py-0.5 rounded-full text-xs font-medium"
                style={{ background: `${brandAccent}30`, color: brandAccent }}
              >
                🎯 {activeHotspot}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setZoom(z => Math.max(z - 0.1, 0.7))}
              className="w-7 h-7 rounded bg-white/10 hover:bg-white/20 text-white text-xs"
            >
              −
            </button>
            <span className="text-white/50 text-xs w-12 text-center">{Math.round(zoom * 100)}%</span>
            <button
              onClick={() => setZoom(z => Math.min(z + 0.1, 1.5))}
              className="w-7 h-7 rounded bg-white/10 hover:bg-white/20 text-white text-xs"
            >
              +
            </button>
          </div>
        </div>

        {/* Quick Category Selection */}
        <div className="flex gap-1 mt-2 overflow-x-auto pb-1 hide-scrollbar">
          {Object.keys(CAR_3D_COORDINATES).slice(0, 8).map((cat) => (
            <button
              key={cat}
              onClick={() => onCategorySelect && onCategorySelect(cat)}
              className={`px-2 py-1 rounded-lg text-xs whitespace-nowrap transition-all ${
                activeHotspot === cat
                  ? 'bg-blue-500 text-white'
                  : 'bg-white/10 text-white/60 hover:bg-white/20'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Glow Border Effect */}
      <div 
        className="absolute inset-0 pointer-events-none rounded-2xl transition-all duration-500"
        style={{
          boxShadow: activeHotspot 
            ? `inset 0 0 40px ${brandAccent}30, 0 0 40px ${brandAccent}20`
            : 'inset 0 0 20px rgba(0,0,0,0.3)',
        }}
      />
    </div>
  );
};

export { CAR_BRAND_3D_ASSETS, CAR_3D_COORDINATES };
export default Cinematic3DStage;
