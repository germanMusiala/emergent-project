import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Card } from './ui/card';
import { Button } from './ui/button';

const API = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

function FeaturedCarsCarousel() {
  const [cars, setCars] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const intervalRef = useRef(null);

  useEffect(() => {
    fetchFeaturedCars();
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  useEffect(() => {
    // Auto-rotate every 5 seconds when there are cars
    if (cars.length > 1) {
      intervalRef.current = setInterval(() => {
        setCurrentIndex((prev) => (prev + 1) % cars.length);
      }, 5000);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [cars.length]);

  const fetchFeaturedCars = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/api/cars/featured?limit=4`);
      setCars(response.data || []);
    } catch (error) {
      console.error('Error fetching featured cars:', error);
      setCars([]);
    } finally {
      setLoading(false);
    }
  };

  // Don't show carousel if loading or no cars
  if (loading) return null;
  if (cars.length === 0) {
    // Show a promo card instead
    return (
      <Card className="fixed top-24 right-4 w-72 bg-gradient-to-br from-blue-600 to-blue-800 shadow-xl border-0 z-40 overflow-hidden text-white">
        <div className="p-5">
          <div className="text-4xl mb-3">🚗</div>
          <h3 className="text-lg font-bold mb-2">Mercado de Veículos</h3>
          <p className="text-sm text-blue-100 mb-4">
            Compre ou venda carros, motos, camiões e muito mais!
          </p>
          <Button
            onClick={() => navigate('/carros')}
            className="w-full bg-white text-blue-700 hover:bg-blue-50 font-semibold text-sm py-2"
          >
            Ver Veículos →
          </Button>
        </div>
      </Card>
    );
  }

  const currentCar = cars[currentIndex];
  if (!currentCar) return null;

  const formatPrice = (price) => {
    return new Intl.NumberFormat('pt-AO', {
      style: 'decimal',
      minimumFractionDigits: 0
    }).format(price) + ' Kzs';
  };

  return (
    <Card className="fixed top-24 right-4 w-72 bg-white shadow-xl border border-gray-200 z-40 overflow-hidden">
      <div className="relative">
        <img
          src={currentCar.images?.[0] || 'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=400'}
          alt={`${currentCar.brand} ${currentCar.model}`}
          className="w-full h-40 object-cover"
        />
        <div className="absolute top-2 left-2 bg-blue-600 text-white text-xs px-2 py-1 rounded-full font-medium">
          Em Destaque
        </div>
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-3">
          <p className="text-white text-sm font-semibold">{currentCar.brand} {currentCar.model}</p>
          <p className="text-white/80 text-xs">{currentCar.year} • {(currentCar.mileage || 0).toLocaleString()} km</p>
        </div>
      </div>
      
      <div className="p-4">
        <p className="text-xl font-bold text-blue-600 mb-1">
          {formatPrice(currentCar.price || 0)}
        </p>
        {currentCar.negotiable && (
          <span className="text-xs text-green-600 font-medium">Preço Negociável</span>
        )}
        <p className="text-xs text-gray-500 mt-1">{currentCar.location}</p>
        
        <Button
          onClick={() => navigate('/carros')}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm py-2 mt-3"
        >
          Ver Todos os Veículos
        </Button>
        
        {/* Pagination dots */}
        {cars.length > 1 && (
          <div className="flex justify-center gap-1.5 mt-3">
            {cars.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentIndex(index)}
                className={`w-2 h-2 rounded-full transition-all ${
                  index === currentIndex ? 'bg-blue-600 w-5' : 'bg-gray-300'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}

export default FeaturedCarsCarousel;
