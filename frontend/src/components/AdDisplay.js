import { useEffect, useState } from "react";
import axios from "axios";
import { API } from "@/App";

// Enhanced Ad Display Component with Glassmorphism
const AdDisplay = ({ position, className = "", style = "glass", size = "auto" }) => {
  const [ad, setAd] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showFullScreen, setShowFullScreen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    fetchAd();
  }, [position]);

  const fetchAd = async () => {
    try {
      const response = await axios.get(`${API}/public/active-ads`);
      const ads = response.data;
      
      // Find ad for this position
      const matchedAd = ads.find(a => a.zone_position === position);
      if (matchedAd) {
        setAd(matchedAd);
      }
    } catch (error) {
      console.error("Error fetching ads:", error);
    } finally {
      setLoading(false);
    }
  };

  // Show placeholder when no ad
  if (loading) {
    return (
      <div className={`ad-zone ${className}`}>
        <div className="animate-pulse bg-white/5 rounded-xl" style={{ width: size === 'auto' ? '100%' : size, height: '120px' }}></div>
      </div>
    );
  }

  if (!ad || !ad.ad_image) {
    // Return styled placeholder for ad space
    return (
      <div className={`ad-zone ${className}`}>
        <div 
          className={`
            relative overflow-hidden rounded-xl border border-dashed
            ${style === 'glass' ? 'bg-white/5 backdrop-blur-sm border-white/20' : 'bg-slate-800/50 border-slate-700'}
          `}
          style={{ width: size === 'auto' ? '100%' : size, minHeight: '100px' }}
        >
          <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center">
            <span className="text-white/30 text-xs font-medium">ESPAÇO PUBLICITÁRIO</span>
            <span className="text-white/20 text-xs mt-1">Anuncie Aqui</span>
          </div>
        </div>
      </div>
    );
  }

  const handleAdClick = (e) => {
    e.stopPropagation();
    setShowFullScreen(true);
  };

  const handleFullScreenClose = () => {
    setShowFullScreen(false);
  };

  const handleGoToUrl = () => {
    if (ad.ad_url) {
      window.open(ad.ad_url, '_blank');
    }
  };

  return (
    <>
      <div 
        className={`ad-zone ${className}`}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <div className={`
          relative overflow-hidden rounded-xl transition-all duration-300 cursor-pointer
          ${style === 'glass' ? 'bg-white/5 backdrop-blur-sm border border-white/10' : ''}
          ${isHovered ? 'scale-[1.02] shadow-2xl shadow-blue-500/20' : ''}
        `}>
          {/* Ad Label */}
          <div className="absolute top-2 left-2 z-10">
            <span className="px-2 py-0.5 rounded-full bg-black/50 backdrop-blur-sm text-white/70 text-xs font-medium">
              AD
            </span>
          </div>

          <img
            src={ad.ad_image}
            alt={ad.zone_name}
            style={{
              width: size === 'auto' ? '100%' : `${ad.width}px`,
              height: 'auto',
              maxHeight: ad.height ? `${ad.height}px` : 'auto',
              objectFit: 'cover'
            }}
            onClick={handleAdClick}
            className="transition-transform duration-500"
            loading="lazy"
          />

          {/* Hover Overlay */}
          <div className={`
            absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent
            flex items-end p-3 transition-opacity duration-300
            ${isHovered ? 'opacity-100' : 'opacity-0'}
          `}>
            <div className="flex items-center justify-between w-full">
              <span className="text-white text-sm font-medium truncate">{ad.zone_name}</span>
              <button className="px-3 py-1 rounded-full bg-blue-500 text-white text-xs font-medium hover:bg-blue-600 transition-colors">
                Ver Mais
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Full Screen Image Viewer */}
      {showFullScreen && (
        <div 
          className="fixed inset-0 bg-black/95 flex items-center justify-center z-[100]"
          onClick={handleFullScreenClose}
        >
          <button
            onClick={handleFullScreenClose}
            className="absolute top-4 right-4 bg-white/20 hover:bg-white/30 text-white p-3 rounded-full text-xl z-10 transition-colors"
          >
            ✕
          </button>

          <div 
            className="max-w-5xl max-h-[90vh] flex flex-col items-center p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={ad.ad_image}
              alt={ad.zone_name}
              className="max-w-full max-h-[70vh] object-contain rounded-2xl shadow-2xl"
            />
            
            <div className="mt-6 text-center text-white">
              <h3 className="text-xl font-bold mb-2">{ad.zone_name}</h3>
              {ad.advertiser_name && (
                <p className="text-gray-300 mb-2">Por: {ad.advertiser_name}</p>
              )}
              
              <div className="flex gap-4 justify-center mt-4">
                {ad.ad_url && (
                  <button
                    onClick={handleGoToUrl}
                    className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white px-6 py-3 rounded-xl font-semibold transition-all hover:scale-105"
                  >
                    Visitar Site →
                  </button>
                )}
                {ad.advertiser_contact && (
                  <a
                    href={`tel:${ad.advertiser_contact}`}
                    className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white px-6 py-3 rounded-xl font-semibold transition-all hover:scale-105"
                  >
                    📞 {ad.advertiser_contact}
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

// Horizontal Banner Ad Component
export const BannerAd = ({ position, className = "" }) => (
  <div className={`w-full ${className}`}>
    <AdDisplay position={position} style="glass" size="auto" />
  </div>
);

// Sidebar Ad Component  
export const SidebarAd = ({ position, className = "" }) => (
  <div className={`${className}`}>
    <AdDisplay position={position} style="glass" size="300px" />
  </div>
);

// Inline Ad Component (for between content)
export const InlineAd = ({ position, className = "" }) => (
  <div className={`my-8 ${className}`}>
    <div className="max-w-4xl mx-auto">
      <AdDisplay position={position} style="glass" size="auto" />
    </div>
  </div>
);

// Fixed position ads
export const TopCenterAd = () => (
  <AdDisplay 
    position="top_center" 
    className="fixed top-0 left-1/2 transform -translate-x-1/2 z-40 mt-2"
  />
);

export const BottomCenterAd = () => (
  <AdDisplay 
    position="bottom_center" 
    className="fixed bottom-0 left-1/2 transform -translate-x-1/2 z-40 mb-2"
  />
);

export const LeftTopCornerAd = () => (
  <AdDisplay 
    position="left_top_corner" 
    className="fixed top-20 left-2 z-30"
  />
);

export const LeftBottomCornerAd = () => (
  <AdDisplay 
    position="left_bottom_corner" 
    className="fixed bottom-20 left-2 z-30"
  />
);

export const CenterLeftSidebarAd = () => (
  <AdDisplay 
    position="center_left_sidebar" 
    className="sticky top-20 mb-4"
  />
);

export const CenterRightSidebarAd = () => (
  <AdDisplay 
    position="center_right_sidebar" 
    className="sticky top-20 mb-4"
  />
);

export const MainHeroBannerAd = () => (
  <AdDisplay 
    position="main_hero_banner" 
    className="mx-auto my-4"
  />
);

// Ad Slots Container Component
export const AdSlotsContainer = ({ children, leftAds = [], rightAds = [] }) => (
  <div className="flex gap-6">
    {/* Left Sidebar Ads */}
    {leftAds.length > 0 && (
      <aside className="hidden xl:block w-[160px] flex-shrink-0 space-y-4 sticky top-20 self-start">
        {leftAds.map((position, idx) => (
          <SidebarAd key={idx} position={position} />
        ))}
      </aside>
    )}

    {/* Main Content */}
    <main className="flex-1 min-w-0">
      {children}
    </main>

    {/* Right Sidebar Ads */}
    {rightAds.length > 0 && (
      <aside className="hidden xl:block w-[160px] flex-shrink-0 space-y-4 sticky top-20 self-start">
        {rightAds.map((position, idx) => (
          <SidebarAd key={idx} position={position} />
        ))}
      </aside>
    )}
  </div>
);

export default AdDisplay;
