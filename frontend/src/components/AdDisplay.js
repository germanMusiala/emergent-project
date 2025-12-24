import { useEffect, useState } from "react";
import axios from "axios";
import { API } from "@/App";

const AdDisplay = ({ position, className = "" }) => {
  const [ad, setAd] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showFullScreen, setShowFullScreen] = useState(false);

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

  if (loading || !ad || !ad.ad_image) {
    return null;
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
      <div className={`ad-zone ${className}`}>
        <img
          src={ad.ad_image}
          alt={ad.zone_name}
          style={{
            width: `${ad.width}px`,
            height: `${ad.height}px`,
            objectFit: 'cover',
            cursor: 'pointer'
          }}
          onClick={handleAdClick}
          className="shadow-lg rounded hover:shadow-xl transition-shadow"
          loading="lazy"
        />
      </div>

      {/* Full Screen Image Viewer */}
      {showFullScreen && (
        <div 
          className="fixed inset-0 bg-black/95 flex items-center justify-center z-[100]"
          onClick={handleFullScreenClose}
        >
          {/* Close Button */}
          <button
            onClick={handleFullScreenClose}
            className="absolute top-4 right-4 bg-white/20 hover:bg-white/30 text-white p-3 rounded-full text-xl z-10 transition-colors"
          >
            ✕
          </button>

          {/* Ad Content */}
          <div 
            className="max-w-5xl max-h-[90vh] flex flex-col items-center p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={ad.ad_image}
              alt={ad.zone_name}
              className="max-w-full max-h-[70vh] object-contain rounded-lg shadow-2xl"
            />
            
            {/* Ad Info */}
            <div className="mt-6 text-center text-white">
              <h3 className="text-xl font-bold mb-2">{ad.zone_name}</h3>
              {ad.advertiser_name && (
                <p className="text-gray-300 mb-2">Por: {ad.advertiser_name}</p>
              )}
              
              {/* Action Buttons */}
              <div className="flex gap-4 justify-center mt-4">
                {ad.ad_url && (
                  <button
                    onClick={handleGoToUrl}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold transition-colors"
                  >
                    Visitar Site →
                  </button>
                )}
                {ad.advertiser_contact && (
                  <a
                    href={`tel:${ad.advertiser_contact}`}
                    className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-semibold transition-colors"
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

export default AdDisplay;
