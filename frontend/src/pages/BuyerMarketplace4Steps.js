import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import axios from "axios";
import { API } from "@/App";

const CATEGORIES = [
  { id: "Motor", name: "Motor e Transmissão", icon: "⚙️" },
  { id: "Travagem", name: "Travagem", icon: "🛑" },
  { id: "Suspensao", name: "Suspensão e Direção", icon: "🔄" },
  { id: "Eletrico", name: "Sistema Elétrico e Iluminação", icon: "⚡" },
  { id: "Arrefecimento", name: "Arrefecimento e Aquecimento", icon: "❄️" },
  { id: "Interior", name: "Interior e Acessórios", icon: "🪑" },
  { id: "Carrocaria", name: "Carroçaria", icon: "🚗" },
  { id: "Filtros", name: "Filtros e Lubrificantes", icon: "🛢️" },
  { id: "Escape", name: "Escape", icon: "💨" },
  { id: "Rodas", name: "Rodas e Pneus", icon: "⭕" }
];

const QUALITIES = [
  { id: "Genuina", name: "Genuína", color: "bg-emerald-100 border-emerald-500 text-emerald-800" },
  { id: "Primeira", name: "Primeira Linha", color: "bg-blue-100 border-blue-500 text-blue-800" },
  { id: "Segunda", name: "Segunda Linha", color: "bg-amber-100 border-amber-500 text-amber-800" },
  { id: "Ocasiao", name: "Ocasião", color: "bg-slate-100 border-slate-500 text-slate-800" }
];

const CAR_BRANDS = [
  "Toyota", "Honda", "BMW", "Mercedes-Benz", "Mazda", "Nissan", "Ford",
  "Volkswagen", "Hyundai", "Kia", "Chevrolet", "Audi", "Mitsubishi", "Peugeot", "Renault"
];

const BuyerMarketplace4Steps = ({ user, onLogout, language, toggleLanguage, token }) => {
  // 4-Step Search States
  const [step, setStep] = useState(1);
  const [selectedBrand, setSelectedBrand] = useState("");
  const [selectedModel, setSelectedModel] = useState("");
  const [selectedQuality, setSelectedQuality] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  
  // Data states
  const [parts, setParts] = useState([]);
  const [cart, setCart] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  
  // Modal states
  const [showCart, setShowCart] = useState(false);
  const [showOrders, setShowOrders] = useState(false);
  const [showImageGallery, setShowImageGallery] = useState(false);
  const [selectedPartImages, setSelectedPartImages] = useState([]);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const fetchParts = async () => {
    if (!selectedBrand || !selectedQuality || !selectedCategory) return;
    
    setLoading(true);
    try {
      let query = `status=approved&category=${selectedCategory}&quality=${selectedQuality}`;
      if (selectedModel) {
        query += `&car_model=${encodeURIComponent(selectedModel)}`;
      } else {
        query += `&car_brand=${selectedBrand}`;
      }
      
      const response = await axios.get(`${API}/car-parts?${query}`);
      setParts(response.data);
    } catch (error) {
      toast.error("Erro ao buscar peças");
    } finally {
      setLoading(false);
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

  useEffect(() => {
    fetchOrders();
  }, []);

  useEffect(() => {
    if (step === 4) {
      fetchParts();
    }
  }, [step, selectedBrand, selectedModel, selectedQuality, selectedCategory]);

  const resetSearch = () => {
    setStep(1);
    setSelectedBrand("");
    setSelectedModel("");
    setSelectedQuality("");
    setSelectedCategory("");
    setParts([]);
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
    toast.success("Adicionado ao carrinho!");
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

  const removeFromCart = (partId) => {
    setCart(cart.filter(item => item.id !== partId));
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    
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

      toast.success("Pedido realizado!");
      setCart([]);
      setShowCart(false);
      fetchOrders();
    } catch (error) {
      toast.error("Erro ao realizar pedido");
    }
  };

  const confirmOrder = async (orderId) => {
    try {
      await axios.patch(`${API}/orders/${orderId}/confirm`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Pedido confirmado! Pagamento liberado.");
      fetchOrders();
    } catch (error) {
      toast.error("Erro ao confirmar pedido");
    }
  };

  const openImageGallery = (images, index = 0) => {
    setSelectedPartImages(images);
    setCurrentImageIndex(index);
    setShowImageGallery(true);
  };

  const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="bg-white shadow-md border-b sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="bankada-logo-container">
              <img src="https://customer-assets.emergentagent.com/job_motorspare-market/artifacts/4kzj2l9t_Bankada_logo.jpg" alt="BANKADA" className="bankada-logo-image-compact" />
              <p className="bankada-tagline-compact">Mercado Digital de Peças Auto</p>
            </div>
            <div>
              <h1 className="text-xl font-bold">BANKADA</h1>
              <p className="text-xs text-slate-600">Mercado Digital de Peças Auto</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button onClick={() => setShowCart(true)} className="relative bg-red-600 hover:bg-red-700">
              🛒 {cart.length > 0 && <span className="absolute -top-2 -right-2 bg-yellow-500 text-black text-xs w-6 h-6 rounded-full flex items-center justify-center font-bold">{cart.length}</span>}
            </Button>
            <Button onClick={() => setShowOrders(true)} variant="outline">📦 Pedidos</Button>
            <Button onClick={toggleLanguage} variant="outline">{language === "en" ? "🇵🇹 PT" : "🇬🇧 EN"}</Button>
            <Button onClick={onLogout} variant="outline" className="text-red-600">Sair</Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <div className="bg-gradient-to-r from-red-600 via-yellow-500 to-slate-800 py-16">
        <div className="max-w-7xl mx-auto px-4">
          <div className="bg-white rounded-2xl p-10 shadow-2xl">
            <div className="text-center">
              <p className="text-3xl font-bold text-slate-700 mb-2">📢 ESPAÇO PUBLICITÁRIO</p>
              <p className="text-xl text-slate-600 mb-3">Anuncie a sua empresa automotiva aqui</p>
              <p className="text-base text-slate-500">Tamanho: 1400x300px | Contacte-nos</p>
            </div>
          </div>
        </div>
      </div>

      {/* 4-Step Search Interface */}
      <div className="bg-white py-12">
        <div className="max-w-5xl mx-auto px-6">
          <h2 className="text-3xl font-bold text-center text-slate-800 mb-8">🔍 Encontre a Peça Ideal em 4 Passos</h2>
          
          {/* Progress Indicator */}
          <div className="flex justify-center items-center mb-8">
            {[1, 2, 3, 4].map((s) => (
              <div key={s} className="flex items-center">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-lg ${
                  step >= s ? 'bg-red-600 text-white' : 'bg-slate-200 text-slate-500'
                }`}>
                  {s}
                </div>
                {s < 4 && <div className={`w-20 h-1 ${
                  step > s ? 'bg-red-600' : 'bg-slate-200'
                }`} />}
              </div>
            ))}
          </div>

          {/* Step 1: Brand & Model */}
          {step === 1 && (
            <Card className="p-8">
              <h3 className="text-2xl font-bold mb-6">Passo 1: Selecione Marca e Modelo</h3>
              <div className="space-y-4">
                <div>
                  <label className="text-lg font-semibold mb-2 block">Marca do Carro</label>
                  <select
                    value={selectedBrand}
                    onChange={(e) => setSelectedBrand(e.target.value)}
                    className="w-full px-4 py-3 text-lg border-2 border-slate-300 rounded-lg"
                  >
                    <option value="">-- Selecione a marca --</option>
                    {CAR_BRANDS.map((brand) => (
                      <option key={brand} value={brand}>{brand}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-lg font-semibold mb-2 block">Modelo do Carro (opcional)</label>
                  <input
                    type="text"
                    value={selectedModel}
                    onChange={(e) => setSelectedModel(e.target.value)}
                    placeholder="Ex: Corolla 2020, Civic 2019..."
                    className="w-full px-4 py-3 text-lg border-2 border-slate-300 rounded-lg"
                  />
                </div>
                <Button
                  onClick={() => setStep(2)}
                  disabled={!selectedBrand}
                  className="w-full h-14 text-xl bg-red-600 hover:bg-red-700 mt-6"
                >
                  Próximo Passo →
                </Button>
              </div>
            </Card>
          )}

          {/* Step 2: Quality */}
          {step === 2 && (
            <Card className="p-8">
              <h3 className="text-2xl font-bold mb-6">Passo 2: Escolha a Qualidade</h3>
              <div className="grid grid-cols-2 gap-6">
                {QUALITIES.map((quality) => (
                  <Card
                    key={quality.id}
                    onClick={() => {
                      setSelectedQuality(quality.id);
                      setStep(3);
                    }}
                    className={`p-8 cursor-pointer hover:shadow-2xl transition-all border-4 ${
                      quality.color
                    } hover:scale-105`}
                  >
                    <h4 className="text-2xl font-bold text-center">{quality.name}</h4>
                  </Card>
                ))}
              </div>
              <Button onClick={() => setStep(1)} variant="outline" className="w-full mt-6">
                ← Voltar
              </Button>
            </Card>
          )}

          {/* Step 3: Category */}
          {step === 3 && (
            <Card className="p-8">
              <h3 className="text-2xl font-bold mb-6">Passo 3: Selecione a Categoria</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                {CATEGORIES.map((category) => (
                  <Card
                    key={category.id}
                    onClick={() => {
                      setSelectedCategory(category.id);
                      setStep(4);
                    }}
                    className="p-6 cursor-pointer hover:shadow-2xl hover:scale-110 transition-all border-2 hover:border-red-500"
                  >
                    <div className="text-center">
                      <div className="text-5xl mb-3">{category.icon}</div>
                      <h4 className="text-sm font-bold">{category.name}</h4>
                    </div>
                  </Card>
                ))}
              </div>
              <Button onClick={() => setStep(2)} variant="outline" className="w-full mt-6">
                ← Voltar
              </Button>
            </Card>
          )}

          {/* Step 4: Results */}
          {step === 4 && (
            <div>
              <Card className="p-6 mb-6 bg-blue-50 border-2 border-blue-300">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-sm text-slate-600">Busca:</p>
                    <p className="font-bold text-lg">
                      {selectedBrand} {selectedModel} • {QUALITIES.find(q => q.id === selectedQuality)?.name} • {CATEGORIES.find(c => c.id === selectedCategory)?.name}
                    </p>
                  </div>
                  <Button onClick={resetSearch} variant="outline">
                    🔄 Nova Busca
                  </Button>
                </div>
              </Card>

              {loading ? (
                <div className="text-center py-20">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto"></div>
                </div>
              ) : parts.length === 0 ? (
                <Card className="p-12 text-center">
                  <div className="text-6xl mb-4">😔</div>
                  <p className="text-xl text-slate-600 mb-4">Nenhuma peça encontrada</p>
                  <Button onClick={resetSearch} className="bg-red-600 hover:bg-red-700">
                    Fazer Nova Busca
                  </Button>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {parts.map((part) => (
                    <Card key={part.id} className="overflow-hidden hover:shadow-2xl transition-all border-2 hover:border-red-500">
                      <div className="relative h-64 bg-slate-100 cursor-pointer" onClick={() => openImageGallery(part.images, 0)}>
                        <img src={part.images[0]} alt={part.title} className="w-full h-full object-cover" />
                        <div className="absolute top-4 right-4 bg-red-600 text-white px-4 py-2 rounded-full font-bold text-lg">
                          {part.price} AOA
                        </div>
                      </div>
                      <div className="p-5">
                        <h3 className="font-bold text-xl mb-2">{part.title}</h3>
                        <p className="text-sm text-slate-600 mb-3">{part.description}</p>
                        <div className="text-sm space-y-1 mb-4">
                          <p>🚗 <strong>Marca:</strong> {part.car_brand}</p>
                          <p>📋 <strong>Modelo:</strong> {part.car_model}</p>
                          <p>🏪 <strong>Vendedor:</strong> {part.store_owner_name}</p>
                        </div>
                        <Button onClick={() => addToCart(part)} className="w-full h-12 bg-red-600 hover:bg-red-700">
                          ➕ Adicionar ao Carrinho
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Cart Modal */}
      <Dialog open={showCart} onOpenChange={setShowCart}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>🛒 Carrinho</DialogTitle></DialogHeader>
          {cart.length === 0 ? (
            <div className="text-center py-12"><p className="text-slate-500 text-lg">Carrinho vazio</p></div>
          ) : (
            <div className="space-y-4">
              {cart.map((item) => (
                <div key={item.id} className="flex items-center gap-4 p-4 border rounded-lg">
                  <img src={item.images[0]} alt={item.title} className="w-20 h-20 object-cover rounded" />
                  <div className="flex-1">
                    <h3 className="font-semibold">{item.title}</h3>
                    <p className="text-sm text-slate-600">{item.car_model}</p>
                    <p className="font-bold text-red-600">{item.price} AOA</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="outline" onClick={() => updateQuantity(item.id, -1)}>-</Button>
                    <span className="w-8 text-center font-semibold">{item.quantity}</span>
                    <Button size="sm" variant="outline" onClick={() => updateQuantity(item.id, 1)}>+</Button>
                  </div>
                  <Button size="sm" variant="outline" className="text-red-600" onClick={() => removeFromCart(item.id)}>🗑️</Button>
                </div>
              ))}
              <div className="border-t pt-4">
                <div className="flex justify-between text-xl font-bold mb-4">
                  <span>Total:</span>
                  <span className="text-red-600">{cartTotal.toFixed(2)} AOA</span>
                </div>
                <Button onClick={handleCheckout} className="w-full h-14 text-lg bg-red-600 hover:bg-red-700">
                  Finalizar Compra
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Orders Modal */}
      <Dialog open={showOrders} onOpenChange={setShowOrders}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>📦 Meus Pedidos</DialogTitle></DialogHeader>
          {orders.length === 0 ? (
            <div className="text-center py-12"><p className="text-slate-500">Nenhum pedido</p></div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => (
                <Card key={order.id} className="p-4">
                  <div className="flex justify-between mb-4">
                    <div>
                      <p className="text-sm text-slate-500">Pedido: {order.id.slice(0, 8)}...</p>
                      <p className="text-sm text-slate-500">{new Date(order.created_at).toLocaleString()}</p>
                    </div>
                    <div className="text-right">
                      <span className={`badge badge-${order.status}`}>{order.status}</span>
                      <p className="font-bold text-lg text-red-600 mt-1">{order.total_amount.toFixed(2)} AOA</p>
                    </div>
                  </div>
                  {order.status === "pending" && (
                    <Button onClick={() => confirmOrder(order.id)} className="w-full bg-green-600 hover:bg-green-700">
                      ✅ Confirmar Recebimento
                    </Button>
                  )}
                </Card>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Image Gallery */}
      <Dialog open={showImageGallery} onOpenChange={setShowImageGallery}>
        <DialogContent className="max-w-6xl max-h-[95vh] p-0 bg-black">
          <button onClick={() => setShowImageGallery(false)} className="absolute top-4 right-4 z-50 bg-white rounded-full w-12 h-12 flex items-center justify-center font-bold text-2xl">✕</button>
          <div className="absolute top-4 left-4 z-50 bg-black/70 text-white px-4 py-2 rounded-full font-bold">
            {currentImageIndex + 1} / {selectedPartImages.length}
          </div>
          <div className="flex items-center justify-center bg-black" style={{ height: '85vh' }}>
            <img src={selectedPartImages[currentImageIndex]} alt="Image" className="max-w-full max-h-full object-contain" />
          </div>
          {selectedPartImages.length > 1 && (
            <>
              <button onClick={() => setCurrentImageIndex((currentImageIndex - 1 + selectedPartImages.length) % selectedPartImages.length)} className="absolute left-4 top-1/2 -translate-y-1/2 bg-white rounded-full w-16 h-16 flex items-center justify-center font-bold text-3xl">‹</button>
              <button onClick={() => setCurrentImageIndex((currentImageIndex + 1) % selectedPartImages.length)} className="absolute right-4 top-1/2 -translate-y-1/2 bg-white rounded-full w-16 h-16 flex items-center justify-center font-bold text-3xl">›</button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default BuyerMarketplace4Steps;