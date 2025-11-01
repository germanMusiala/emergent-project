import { useEffect, useState } from "react";
import axios from "axios";
import { API } from "@/App";

const AdDisplay = ({ position, className = "" }) => {
  const [ad, setAd] = useState(null);
  const [loading, setLoading] = useState(true);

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

  const handleAdClick = () => {
    if (ad.ad_url) {
      window.open(ad.ad_url, '_blank');
    }
  };

  return (
    <div className={`ad-zone ${className}`}>
      <img
        src={ad.ad_image}
        alt={ad.zone_name}
        style={{
          width: `${ad.width}px`,
          height: `${ad.height}px`,
          objectFit: 'cover',
          cursor: ad.ad_url ? 'pointer' : 'default'
        }}
        onClick={handleAdClick}
        className="shadow-lg rounded"
      />
    </div>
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
