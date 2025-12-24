import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Card } from './ui/card';
import { Button } from './ui/button';

const API = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

function FeaturedCarsCarousel() {
  const [cars, setCars] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    fetchFeaturedCars();
    // Auto-rotate every 5 seconds
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % cars.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [cars.length]);

  const fetchFeaturedCars = async () => {
    try {
      const response = await axios.get(`${API}/api/cars/featured?limit=4`);
      setCars(response.data);
    } catch (error) {
      console.error('Error fetching featured cars:', error);
    }
  };

  if (cars.length === 0) return null;

  const currentCar = cars[currentIndex];

  return (
    <Card className="fixed top-24 right-4 w-80 bg-white shadow-xl border border-gray-200 z-40 overflow-hidden">
      <div className="relative">
        <img
          src={currentCar.images?.[0] || 'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=400'}
          alt={`${currentCar.brand} ${currentCar.model}`}
          className="w-full h-48 object-cover"
        />
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-3">
          <p className="text-white text-sm font-semibold">{currentCar.brand} {currentCar.model}</p>
          <p className="text-white text-xs">{currentCar.year} • {currentCar.mileage.toLocaleString()} km</p>
        </div>
      </div>
      
      <div className="p-4">
        <p className="text-2xl font-bold text-blue-600 mb-2">
          {currentCar.price.toLocaleString()} Kzs
        </p>
        <p className="text-xs text-gray-600 mb-3 line-clamp-2">{currentCar.description || currentCar.features.join(', ')}</p>
        
        <Button
          onClick={() => navigate('/carros')}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm py-2"
        >
          Ver Todos os Carros
        </Button>
        
        {/* Pagination dots */}
        <div className="flex justify-center gap-1.5 mt-3">
          {cars.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentIndex(index)}
              className={`w-2 h-2 rounded-full transition-all ${
                index === currentIndex ? 'bg-blue-600 w-6' : 'bg-gray-300'
              }`}
            />
          ))}
        </div>
      </div>
    </Card>
  );
}

export default FeaturedCarsCarousel;
