import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import axios from "axios";
import { API, translations } from "@/App";

const CATEGORIES = [
  { id: "Cooling", namePt: "Sistema de Arrefecimento", nameEn: "Cooling System", icon: "❄️" },
  { id: "Engine", namePt: "Motor", nameEn: "Engine", icon: "⚙️" },
  { id: "Brakes", namePt: "Travões", nameEn: "Brakes", icon: "🛑" },
  { id: "Tires", namePt: "Pneus", nameEn: "Tires & Wheels", icon: "⭕" },
  { id: "Electrical", namePt: "Sistema Elétrico", nameEn: "Electrical", icon: "⚡" },
  { id: "Body", namePt: "Carroçaria", nameEn: "Body Parts", icon: "🚗" },
  { id: "Maintenance", namePt: "Kits de Manutenção", nameEn: "Maintenance Kits", icon: "🔧" },
  { id: "Other", namePt: "Outros", nameEn: "Other Parts", icon: "📦" }
];

const BuyerMarketplace = ({ user, onLogout, language, toggleLanguage, token }) => {
  const [parts, setParts] = useState([]);
  const [filteredParts, setFilteredParts] = useState([]);
  const [cart, setCart] = useState([]);
  const [orders, setOrders] = useState([]);
  const [showCart, setShowCart] = useState(false);
  const [showOrders, setShowOrders] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  
  // Virtual Garage states
  const [myGarage, setMyGarage] = useState([]);
  const [selectedCar, setSelectedCar] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [showAddCar, setShowAddCar] = useState(false);
  const [carForm, setCarForm] = useState({ car_name: "", car_model: "", car_year: "" });
  
  const t = translations[language];

  useEffect(() => {
    fetchGarage();
    fetchOrders();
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
  }, [searchQuery, parts]);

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

  const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
      </div>
    );
  }

  // Step 1: No cars in garage - Show add car form
  if (myGarage.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
        <header className="bg-white shadow-md border-b">
          <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
            <div className="flex items-center gap-3">
              <img src="https://customer-assets.emergentagent.com/job_motorspare-market/artifacts/4kzj2l9t_Bankada_logo.jpg" alt="BANKADA" className="h-10" />
              <h1 className="text-xl font-bold">BANKADA</h1>
            </div>
            <div className="flex gap-3">
              <Button onClick={toggleLanguage} variant="outline">{language === "en" ? "🇵🇹 PT" : "🇬🇧 EN"}</Button>
              <Button onClick={onLogout} variant="outline" className="text-red-600">Sair</Button>
            </div>
          </div>
        </header>
        <main className="max-w-4xl mx-auto px-4 py-16 text-center">
          <div className="mb-8">
            <div className="text-8xl mb-6">🚗</div>
            <h2 className="text-3xl font-bold text-slate-800 mb-4">Bem-vindo à BANKADA!</h2>
            <p className="text-xl text-slate-600 mb-8">Comece adicionando o seu carro à garagem virtual</p>
          </div>
          <Card className="p-12 max-w-md mx-auto shadow-xl">
            <form onSubmit={addCarToGarage} className="space-y-6">
              <div className="text-left">
                <label className="text-lg font-medium">Nome do Carro</label>
                <Input
                  value={carForm.car_name}
                  onChange={(e) => setCarForm({ ...carForm, car_name: e.target.value })}
                  placeholder="Ex: O meu Toyota"
                  className="h-12 text-lg mt-2"
                  required
                />
              </div>
              <div className="text-left">
                <label className="text-lg font-medium">Modelo</label>
                <Input
                  value={carForm.car_model}
                  onChange={(e) => setCarForm({ ...carForm, car_model: e.target.value })}
                  placeholder="Ex: Toyota Corolla"
                  className="h-12 text-lg mt-2"
                  required
                />
              </div>
              <div className="text-left">
                <label className="text-lg font-medium">Ano</label>
                <Input
                  value={carForm.car_year}
                  onChange={(e) => setCarForm({ ...carForm, car_year: e.target.value })}
                  placeholder="Ex: 2020"
                  className="h-12 text-lg mt-2"
                  required
                />
              </div>
              <Button type="submit" className="w-full h-14 text-lg bg-red-600 hover:bg-red-700">
                ➕ Adicionar Carro
              </Button>
            </form>
          </Card>
        </main>
      </div>
    );
  }

  // Step 2: Show garage if no car selected
  if (!selectedCar) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
        <header className="bg-white shadow-md border-b">
          <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
            <div className="flex items-center gap-3">
              <img src="https://customer-assets.emergentagent.com/job_motorspare-market/artifacts/4kzj2l9t_Bankada_logo.jpg" alt="BANKADA" className="h-10" />
              <h1 className="text-xl font-bold">BANKADA</h1>
            </div>
            <div className="flex gap-3">
              <Button onClick={() => setShowCart(true)} className="bg-red-600 hover:bg-red-700 relative">
                🛒 Carrinho {cart.length > 0 && <span className="absolute -top-2 -right-2 bg-yellow-500 text-black text-xs w-6 h-6 rounded-full flex items-center justify-center font-bold">{cart.length}</span>}
              </Button>
              <Button onClick={() => setShowOrders(true)} variant="outline">Pedidos</Button>
              <Button onClick={toggleLanguage} variant="outline">{language === "en" ? "🇵🇹 PT" : "🇬🇧 EN"}</Button>
              <Button onClick={onLogout} variant="outline" className="text-red-600">Sair</Button>
            </div>
          </div>
        </header>
        <main className="max-w-6xl mx-auto px-4 py-12">
          <div className="flex justify-between items-center mb-8">
            <h2 className="text-3xl font-bold text-slate-800">🚗 Minha Garagem</h2>
            <Button onClick={() => setShowAddCar(true)} className="bg-red-600 hover:bg-red-700 h-12 text-lg">
              ➕ Adicionar Carro
            </Button>
          </div>
          <p className="text-lg text-slate-600 mb-8">Selecione o carro para encontrar peças:</p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {myGarage.map((car) => (
              <Card
                key={car.id}
                onClick={() => setSelectedCar(car)}
                className="p-8 cursor-pointer hover:shadow-2xl hover:scale-105 transition-all duration-300 border-2 border-slate-200 hover:border-red-500"
              >
                <div className="text-center">
                  <div className="text-6xl mb-4">🚘</div>
                  <h3 className="text-2xl font-bold text-slate-800 mb-2">{car.car_name}</h3>
                  <p className="text-lg text-slate-600">{car.car_model}</p>
                  <p className="text-md text-slate-500">Ano: {car.car_year}</p>
                  <Button
                    onClick={(e) => { e.stopPropagation(); deleteCar(car.id); }}
                    variant="ghost"
                    className="mt-4 text-red-600 hover:text-red-700"
                  >
                    🗑️ Remover
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </main>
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
      </div>
    );
  }

  // Step 3: Show categories if car selected but no category
  if (selectedCar && !selectedCategory) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
        <header className="bg-white shadow-md border-b">
          <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
            <div className="flex items-center gap-3">
              <img src="https://customer-assets.emergentagent.com/job_motorspare-market/artifacts/4kzj2l9t_Bankada_logo.jpg" alt="BANKADA" className="h-10" />
              <div>
                <h1 className="text-xl font-bold">BANKADA</h1>
                <p className="text-sm text-slate-600">{selectedCar.car_name} - {selectedCar.car_model}</p>
              </div>
            </div>
            <div className="flex gap-3">
              <Button onClick={() => setSelectedCar(null)} variant="outline">← Voltar</Button>
              <Button onClick={() => setShowCart(true)} className="bg-red-600 hover:bg-red-700 relative">
                🛒 {cart.length > 0 && <span className="absolute -top-2 -right-2 bg-yellow-500 text-black text-xs w-6 h-6 rounded-full flex items-center justify-center font-bold">{cart.length}</span>}
              </Button>
              <Button onClick={onLogout} variant="outline" className="text-red-600">Sair</Button>
            </div>
          </div>
        </header>
        <main className="max-w-6xl mx-auto px-4 py-12">
          <h2 className="text-3xl font-bold text-slate-800 mb-4">Escolha a Categoria:</h2>
          <p className="text-lg text-slate-600 mb-8">Que tipo de peça você precisa?</p>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {CATEGORIES.map((category) => (
              <Card
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                className="p-8 cursor-pointer hover:shadow-2xl hover:scale-105 transition-all duration-300 border-2 border-slate-200 hover:border-red-500"
              >
                <div className="text-center">
                  <div className="text-6xl mb-4">{category.icon}</div>
                  <h3 className="text-lg font-bold text-slate-800">{language === "pt" ? category.namePt : category.nameEn}</h3>
                </div>
              </Card>
            ))}
          </div>
        </main>
      </div>
    );
  }

  // Step 4: Show parts for selected car and category
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="bg-white shadow-md border-b sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <img 
                src="https://customer-assets.emergentagent.com/job_motorspare-market/artifacts/4kzj2l9t_Bankada_logo.jpg" 
                alt="BANKADA" 
                className="h-10 w-auto object-contain"
              />
              <div>
                <h1 className="text-xl font-bold text-slate-800">{t.appName}</h1>
                <p className="text-xs text-slate-600">{selectedCar?.car_name} • {CATEGORIES.find(c => c.id === selectedCategory)?.[language === "pt" ? "namePt" : "nameEn"]}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Button
                onClick={() => setShowOrders(true)}
                variant="outline"
                data-testid="view-orders-btn"
              >
                {t.orders}
              </Button>
              <Button
                onClick={() => setShowCart(true)}
                className="relative bg-blue-600 hover:bg-blue-700 text-white"
                data-testid="cart-btn"
              >
                {t.cart}
                {cart.length > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-6 h-6 flex items-center justify-center">
                    {cart.length}
                  </span>
                )}
              </Button>
              <Button onClick={toggleLanguage} variant="outline" data-testid="language-toggle-btn">
                {language === "en" ? "🇵🇹 PT" : "🇬🇧 EN"}
              </Button>
              <Button onClick={onLogout} variant="outline" className="text-red-600 hover:text-red-700" data-testid="logout-btn">
                {t.logout}
              </Button>
            </div>
          </div>

          {/* Search Bar */}
          <div className="mt-4">
            <Input
              type="search"
              placeholder={`${t.search} car parts...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="max-w-2xl"
              data-testid="search-input"
            />
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <div className="relative bg-gradient-to-r from-red-600 via-yellow-500 to-slate-800 text-white py-20 overflow-hidden">
        <div className="absolute inset-0 opacity-20">
          <img
            src="https://images.unsplash.com/photo-1567789884554-0b844b597180?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzZ8MHwxfHNlYXJjaHwxfHxhdXRvbW90aXZlfGVufDB8fHx8MTc2MDUxODQ3OHww&ixlib=rb-4.1.0&q=85"
            alt="Hero"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="flex items-center justify-center mb-6">
            <img 
              src="https://customer-assets.emergentagent.com/job_motorspare-market/artifacts/4kzj2l9t_Bankada_logo.jpg" 
              alt="BANKADA Logo" 
              className="h-32 w-auto object-contain"
            />
          </div>
          <h2 className="text-4xl md:text-5xl font-bold mb-4">Mercado Digital de Peças Auto em Angola</h2>
          <p className="text-xl text-white/90 mb-8">Encontre peças autênticas de vendedores confiáveis</p>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <h2 className="text-2xl font-bold text-slate-800 mb-6">Available Parts</h2>
        
        {filteredParts.length === 0 ? (
          <div className="text-center py-20">
            <svg className="w-20 h-20 mx-auto mb-4 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-slate-500 text-lg">No parts found</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredParts.map((part) => (
              <Card key={part.id} className="overflow-hidden hover:shadow-xl transition-all duration-300 card-hover" data-testid={`part-card-${part.id}`}>
                <div className="relative h-56 overflow-hidden">
                  <img
                    src={part.images[0] || "https://via.placeholder.com/300"}
                    alt={part.title}
                    className="w-full h-full object-cover hover:scale-110 transition-transform duration-300"
                  />
                  <div className="absolute top-3 right-3">
                    <div className="bg-blue-600 text-white px-3 py-1 rounded-full text-sm font-bold">
                      {part.price} AOA
                    </div>
                  </div>
                </div>
                <div className="p-4">
                  <h3 className="font-bold text-slate-800 mb-2 line-clamp-1">{part.title}</h3>
                  <p className="text-sm text-slate-600 mb-3 line-clamp-2">{part.description}</p>
                  <div className="text-xs text-slate-500 space-y-1 mb-4">
                    <p><strong>{t.carModel}:</strong> {part.car_model}</p>
                    <p><strong>{t.partType}:</strong> {part.part_type}</p>
                    <p><strong>Seller:</strong> {part.store_owner_name}</p>
                  </div>
                  <Button
                    onClick={() => addToCart(part)}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                    data-testid={`add-to-cart-${part.id}`}
                  >
                    {t.addToCart}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>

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
    </div>
  );
};

export default BuyerMarketplace;
