import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { toast } from 'react-hot-toast';

const API = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

const CAR_BRANDS = ['Toyota', 'Honda', 'BMW', 'Mercedes-Benz', 'Nissan', 'Ford', 'Chevrolet', 'Hyundai', 'Kia', 'Mazda'];
const VEHICLE_TYPES = ['Sedan', 'SUV', 'Truck (Light)', 'Truck (Heavy)', 'Van', 'Motorcycle', 'Commercial Vehicle', 'Construction Vehicle'];
const CONDITIONS = ['New', 'Used - Like New', 'Used - Good', 'Used - Fair'];
const FUEL_TYPES = ['Gasoline', 'Diesel', 'Electric', 'Hybrid', 'Other'];

function CarMarketplace({ user, token }) {
  const [cars, setCars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showSellModal, setShowSellModal] = useState(false);
  const [selectedCar, setSelectedCar] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchCars();
  }, []);

  const fetchCars = async () => {
    try {
      const response = await axios.get(`${API}/api/cars/search`);
      setCars(response.data);
    } catch (error) {
      console.error('Error fetching cars:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-md border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <img 
                src="https://customer-assets.emergentagent.com/job_motorspare-market/artifacts/4kzj2l9t_Bankada_logo.jpg" 
                alt="BANKADA" 
                className="h-12 w-auto"
              />
              <div>
                <h1 className="text-xl font-bold text-gray-900">Mercado de Carros</h1>
                <p className="text-xs text-gray-600">Compre e Venda Veículos</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Button
                onClick={() => navigate('/')}
                className="bg-white hover:bg-gray-50 text-gray-700 font-medium px-4 py-2 text-sm border border-gray-300"
              >
                Voltar para Peças
              </Button>
              <Button
                onClick={() => setShowSellModal(true)}
                className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2 text-sm"
              >
                Vender Meu Carro
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">Carros à Venda</h2>
          <p className="text-gray-600">Encontre o veículo perfeito para você</p>
        </div>

        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {cars.map((car) => (
              <Card key={car.id} className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer" onClick={() => setSelectedCar(car)}>
                <img
                  src={car.images?.[0] || 'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=400'}
                  alt={`${car.brand} ${car.model}`}
                  className="w-full h-48 object-cover"
                />
                <div className="p-4">
                  <h3 className="font-bold text-lg text-gray-900">{car.brand} {car.model}</h3>
                  <p className="text-sm text-gray-600">{car.year} • {car.mileage} km • {car.condition}</p>
                  <p className="text-2xl font-bold text-blue-600 mt-2">{car.price.toLocaleString()} Kzs</p>
                  <Button className="w-full mt-3 bg-blue-600 hover:bg-blue-700 text-white">Ver Detalhes</Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default CarMarketplace;
