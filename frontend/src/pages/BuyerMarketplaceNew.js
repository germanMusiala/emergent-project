import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import axios from "axios";
import { API, translations } from "@/App";

const CATEGORIES = [
  { id: "Cooling", name: "Sistema de Arrefecimento", icon: "❄️", nameEn: "Cooling System" },
  { id: "Engine", name: "Motor", icon: "⚙️", nameEn: "Engine" },
  { id: "Brakes", name: "Travões", icon: "🛑", nameEn: "Brakes" },
  { id: "Tires", name: "Pneus", icon: "⭕", nameEn: "Tires & Wheels" },
  { id: "Electrical", name: "Sistema Elétrico", icon: "⚡", nameEn: "Electrical" },
  { id: "Body", name: "Carroçaria", icon: "🚗", nameEn: "Body Parts" },
  { id: "Maintenance", name: "Kits de Manutenção", icon: "🔧", nameEn: "Maintenance Kits" },
  { id: "Other", name: "Outros", icon: "📦", nameEn: "Other Parts" }
];

const BuyerMarketplaceNew = ({ user, onLogout, language, toggleLanguage, token }) => {
  const [myGarage, setMyGarage] = useState([]);
  const [selectedCar, setSelectedCar] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [parts, setParts] = useState([]);
  const [cart, setCart] = useState([]);
  const [orders, setOrders] = useState([]);
  const [showAddCar, setShowAddCar] = useState(false);
  const [showCart, setShowCart] = useState(false);
  const [showOrders, setShowOrders] = useState(false);
  const [loading, setLoading] = useState(true);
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
    try {
      const response = await axios.get(
        `${API}/car-parts?status=approved&car_model=${encodeURIComponent(selectedCar.car_model)}&category=${selectedCategory}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setParts(response.data);
    } catch (error) {
      toast.error("Failed to fetch parts");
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
      toast.success("Carro adicionado à garagem!");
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

  const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  if (loading) {
    return (
      <div className=\"flex items-center justify-center min-h-screen\">
        <div className=\"animate-spin rounded-full h-12 w-12 border-b-2 border-red-600\"></div>
      </div>
    );
  }

  // Step 1: No cars in garage
  if (myGarage.length === 0) {
    return (
      <div className=\"min-h-screen bg-gradient-to-br from-slate-50 to-slate-100\">
        <header className=\"bg-white shadow-md border-b\">
          <div className=\"max-w-7xl mx-auto px-4 py-4 flex justify-between items-center\">
            <div className=\"flex items-center gap-3\">
              <img src=\"https://customer-assets.emergentagent.com/job_motorspare-market/artifacts/4kzj2l9t_Bankada_logo.jpg\" alt=\"BANKADA\" className=\"h-10\" />
              <h1 className=\"text-xl font-bold\">BANKADA</h1>
            </div>
            <div className=\"flex gap-3\">
              <Button onClick={toggleLanguage} variant=\"outline\">{language === \"en\" ? \"🇵🇹 PT\" : \"🇬🇧 EN\"}</Button>
              <Button onClick={onLogout} variant=\"outline\" className=\"text-red-600\">Sair</Button>
            </div>
          </div>
        </header>

        <main className=\"max-w-4xl mx-auto px-4 py-16 text-center\">
          <div className=\"mb-8\">
            <div className=\"text-8xl mb-6\">🚗</div>
            <h2 className=\"text-3xl font-bold text-slate-800 mb-4\">Bem-vindo à BANKADA!</h2>
            <p className=\"text-xl text-slate-600 mb-8\">Comece adicionando o seu carro à garagem virtual</p>
          </div>

          <Card className=\"p-12 max-w-md mx-auto\">
            <form onSubmit={addCarToGarage} className=\"space-y-6\">
              <div>
                <Label className=\"text-lg\">Nome do Carro</Label>
                <Input
                  value={carForm.car_name}
                  onChange={(e) => setCarForm({ ...carForm, car_name: e.target.value })}
                  placeholder=\"Ex: O meu Toyota\"
                  className=\"h-12 text-lg mt-2\"
                  required
                />
              </div>
              <div>
                <Label className=\"text-lg\">Modelo</Label>
                <Input
                  value={carForm.car_model}
                  onChange={(e) => setCarForm({ ...carForm, car_model: e.target.value })}
                  placeholder=\"Ex: Toyota Corolla\"
                  className=\"h-12 text-lg mt-2\"
                  required
                />
              </div>
              <div>
                <Label className=\"text-lg\">Ano</Label>
                <Input
                  value={carForm.car_year}
                  onChange={(e) => setCarForm({ ...carForm, car_year: e.target.value })}
                  placeholder=\"Ex: 2020\"
                  className=\"h-12 text-lg mt-2\"
                  required
                />
              </div>
              <Button type=\"submit\" className=\"w-full h-14 text-lg bg-red-600 hover:bg-red-700\">
                ➕ Adicionar Carro
              </Button>
            </form>
          </Card>
        </main>
      </div>
    );
  }

  // Step 2: Select car from garage
  if (!selectedCar) {
    return (
      <div className=\"min-h-screen bg-gradient-to-br from-slate-50 to-slate-100\">
        <header className=\"bg-white shadow-md border-b\">
          <div className=\"max-w-7xl mx-auto px-4 py-4 flex justify-between items-center\">
            <div className=\"flex items-center gap-3\">
              <img src=\"https://customer-assets.emergentagent.com/job_motorspare-market/artifacts/4kzj2l9t_Bankada_logo.jpg\" alt=\"BANKADA\" className=\"h-10\" />
              <h1 className=\"text-xl font-bold\">BANKADA</h1>
            </div>
            <div className=\"flex gap-3\">
              <Button onClick={() => setShowCart(true)} className=\"bg-red-600 hover:bg-red-700 relative\">
                🛒 Carrinho {cart.length > 0 && <span className=\"absolute -top-2 -right-2 bg-yellow-500 text-black text-xs w-6 h-6 rounded-full flex items-center justify-center font-bold\">{cart.length}</span>}
              </Button>
              <Button onClick={() => setShowOrders(true)} variant=\"outline\">Pedidos</Button>
              <Button onClick={toggleLanguage} variant=\"outline\">{language === \"en\" ? \"🇵🇹 PT\" : \"🇬🇧 EN\"}</Button>
              <Button onClick={onLogout} variant=\"outline\" className=\"text-red-600\">Sair</Button>
            </div>
          </div>
        </header>

        <main className=\"max-w-6xl mx-auto px-4 py-12\">
          <div className=\"flex justify-between items-center mb-8\">
            <h2 className=\"text-3xl font-bold text-slate-800\">🚗 Minha Garagem</h2>
            <Button onClick={() => setShowAddCar(true)} className=\"bg-red-600 hover:bg-red-700 h-12 text-lg\">
              ➕ Adicionar Carro
            </Button>
          </div>

          <p className=\"text-lg text-slate-600 mb-8\">Selecione o carro para encontrar peças:</p>

          <div className=\"grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6\">
            {myGarage.map((car) => (
              <Card
                key={car.id}
                onClick={() => setSelectedCar(car)}
                className=\"p-8 cursor-pointer hover:shadow-2xl hover:scale-105 transition-all duration-300 border-2 border-slate-200 hover:border-red-500\"
              >
                <div className=\"text-center\">
                  <div className=\"text-6xl mb-4\">🚘</div>
                  <h3 className=\"text-2xl font-bold text-slate-800 mb-2\">{car.car_name}</h3>
                  <p className=\"text-lg text-slate-600\">{car.car_model}</p>
                  <p className=\"text-md text-slate-500\">Ano: {car.car_year}</p>
                  <Button
                    onClick={(e) => { e.stopPropagation(); deleteCar(car.id); }}
                    variant=\"ghost\"
                    className=\"mt-4 text-red-600 hover:text-red-700\"
                  >
                    🗑️ Remover
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </main>

        {/* Add Car Modal */}
        <Dialog open={showAddCar} onOpenChange={setShowAddCar}>
          <DialogContent className=\"max-w-md\">
            <DialogHeader>
              <DialogTitle className=\"text-2xl\">Adicionar Novo Carro</DialogTitle>
            </DialogHeader>
            <form onSubmit={addCarToGarage} className=\"space-y-4\">
              <div>
                <Label>Nome do Carro</Label>
                <Input
                  value={carForm.car_name}
                  onChange={(e) => setCarForm({ ...carForm, car_name: e.target.value })}
                  placeholder=\"Ex: O meu Toyota\"
                  className=\"h-12\"
                  required
                />
              </div>
              <div>
                <Label>Modelo</Label>
                <Input
                  value={carForm.car_model}
                  onChange={(e) => setCarForm({ ...carForm, car_model: e.target.value })}
                  placeholder=\"Ex: Toyota Corolla\"
                  className=\"h-12\"
                  required
                />
              </div>
              <div>
                <Label>Ano</Label>
                <Input
                  value={carForm.car_year}
                  onChange={(e) => setCarForm({ ...carForm, car_year: e.target.value })}
                  placeholder=\"Ex: 2020\"
                  className=\"h-12\"
                  required
                />
              </div>
              <Button type=\"submit\" className=\"w-full h-12 bg-red-600 hover:bg-red-700\">
                Adicionar
              </Button>
            </form>
          </DialogContent>
        </Dialog>

        {/* Cart and Orders modals (same as before) */}
        <Dialog open={showCart} onOpenChange={setShowCart}>
          <DialogContent className=\"max-w-3xl max-h-[90vh] overflow-y-auto\">
            <DialogHeader>
              <DialogTitle>🛒 Carrinho</DialogTitle>
            </DialogHeader>
            {cart.length === 0 ? (
              <div className=\"text-center py-12\"><p className=\"text-slate-500 text-lg\">Carrinho vazio</p></div>
            ) : (
              <div className=\"space-y-4\">
                {cart.map((item) => (
                  <div key={item.id} className=\"flex items-center gap-4 p-4 border rounded-lg\">
                    <img src={item.images[0]} alt={item.title} className=\"w-20 h-20 object-cover rounded\" />
                    <div className=\"flex-1\">
                      <h3 className=\"font-semibold\">{item.title}</h3>
                      <p className=\"text-sm text-slate-600\">{item.car_model}</p>
                      <p className=\"font-bold text-red-600\">{item.price} AOA</p>
                    </div>
                    <div className=\"flex items-center gap-2\">
                      <Button size=\"sm\" variant=\"outline\" onClick={() => updateQuantity(item.id, -1)}>-</Button>
                      <span className=\"w-8 text-center font-semibold\">{item.quantity}</span>
                      <Button size=\"sm\" variant=\"outline\" onClick={() => updateQuantity(item.id, 1)}>+</Button>
                    </div>
                    <Button size=\"sm\" variant=\"outline\" className=\"text-red-600\" onClick={() => removeFromCart(item.id)}>🗑️</Button>
                  </div>
                ))}
                <div className=\"border-t pt-4\">
                  <div className=\"flex justify-between text-xl font-bold mb-4\">
                    <span>Total:</span>
                    <span className=\"text-red-600\">{cartTotal.toFixed(2)} AOA</span>
                  </div>
                  <Button onClick={handleCheckout} className=\"w-full h-14 text-lg bg-red-600 hover:bg-red-700\">
                    Finalizar Compra
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        <Dialog open={showOrders} onOpenChange={setShowOrders}>
          <DialogContent className=\"max-w-4xl max-h-[90vh] overflow-y-auto\">
            <DialogHeader>
              <DialogTitle>📦 Meus Pedidos</DialogTitle>
            </DialogHeader>
            {orders.length === 0 ? (
              <div className=\"text-center py-12\"><p className=\"text-slate-500\">Nenhum pedido ainda</p></div>
            ) : (
              <div className=\"space-y-4\">
                {orders.map((order) => (
                  <Card key={order.id} className=\"p-4\">
                    <div className=\"flex justify-between mb-4\">
                      <div>
                        <p className=\"text-sm text-slate-500\">Pedido: {order.id.slice(0, 8)}...</p>
                        <p className=\"text-sm text-slate-500\">{new Date(order.created_at).toLocaleString()}</p>
                      </div>
                      <div className=\"text-right\">
                        <span className={`badge badge-${order.status} text-sm px-3 py-1 rounded-full`}>{order.status}</span>
                        <p className=\"font-bold text-lg text-red-600 mt-1\">{order.total_amount.toFixed(2)} AOA</p>
                      </div>
                    </div>
                    {order.status === \"pending\" && (
                      <Button onClick={() => confirmOrder(order.id)} className=\"w-full bg-green-600 hover:bg-green-700\">
                        ✅ Confirmar Recebimento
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
  }

  // Step 3: Select category
  if (!selectedCategory) {
    return (
      <div className=\"min-h-screen bg-gradient-to-br from-slate-50 to-slate-100\">
        <header className=\"bg-white shadow-md border-b\">
          <div className=\"max-w-7xl mx-auto px-4 py-4 flex justify-between items-center\">
            <div className=\"flex items-center gap-3\">
              <img src=\"https://customer-assets.emergentagent.com/job_motorspare-market/artifacts/4kzj2l9t_Bankada_logo.jpg\" alt=\"BANKADA\" className=\"h-10\" />
              <div>
                <h1 className=\"text-xl font-bold\">BANKADA</h1>
                <p className=\"text-sm text-slate-600\">{selectedCar.car_name} - {selectedCar.car_model}</p>
              </div>
            </div>
            <div className=\"flex gap-3\">
              <Button onClick={() => setSelectedCar(null)} variant=\"outline\">← Voltar</Button>
              <Button onClick={() => setShowCart(true)} className=\"bg-red-600 hover:bg-red-700 relative\">
                🛒 {cart.length > 0 && <span className=\"absolute -top-2 -right-2 bg-yellow-500 text-black text-xs w-6 h-6 rounded-full flex items-center justify-center font-bold\">{cart.length}</span>}
              </Button>
              <Button onClick={onLogout} variant=\"outline\" className=\"text-red-600\">Sair</Button>
            </div>
          </div>
        </header>

        <main className=\"max-w-6xl mx-auto px-4 py-12\">
          <h2 className=\"text-3xl font-bold text-slate-800 mb-4\">Escolha a Categoria:</h2>
          <p className=\"text-lg text-slate-600 mb-8\">Que tipo de peça você precisa?</p>

          <div className=\"grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6\">
            {CATEGORIES.map((category) => (
              <Card
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                className=\"p-8 cursor-pointer hover:shadow-2xl hover:scale-105 transition-all duration-300 border-2 border-slate-200 hover:border-red-500\"
              >
                <div className=\"text-center\">
                  <div className=\"text-6xl mb-4\">{category.icon}</div>
                  <h3 className=\"text-lg font-bold text-slate-800\">{language === \"pt\" ? category.name : category.nameEn}</h3>
                </div>
              </Card>
            ))}
          </div>
        </main>

        {/* Cart Modal */}
        <Dialog open={showCart} onOpenChange={setShowCart}>
          <DialogContent className=\"max-w-3xl max-h-[90vh] overflow-y-auto\">
            <DialogHeader>
              <DialogTitle>🛒 Carrinho</DialogTitle>
            </DialogHeader>
            {cart.length === 0 ? (
              <div className=\"text-center py-12\"><p className=\"text-slate-500 text-lg\">Carrinho vazio</p></div>
            ) : (
              <div className=\"space-y-4\">
                {cart.map((item) => (
                  <div key={item.id} className=\"flex items-center gap-4 p-4 border rounded-lg\">
                    <img src={item.images[0]} alt={item.title} className=\"w-20 h-20 object-cover rounded\" />
                    <div className=\"flex-1\">
                      <h3 className=\"font-semibold\">{item.title}</h3>
                      <p className=\"text-sm text-slate-600\">{item.car_model}</p>
                      <p className=\"font-bold text-red-600\">{item.price} AOA</p>
                    </div>
                    <div className=\"flex items-center gap-2\">
                      <Button size=\"sm\" variant=\"outline\" onClick={() => updateQuantity(item.id, -1)}>-</Button>
                      <span className=\"w-8 text-center font-semibold\">{item.quantity}</span>
                      <Button size=\"sm\" variant=\"outline\" onClick={() => updateQuantity(item.id, 1)}>+</Button>
                    </div>
                    <Button size=\"sm\" variant=\"outline\" className=\"text-red-600\" onClick={() => removeFromCart(item.id)}>🗑️</Button>
                  </div>
                ))}
                <div className=\"border-t pt-4\">
                  <div className=\"flex justify-between text-xl font-bold mb-4\">
                    <span>Total:</span>
                    <span className=\"text-red-600\">{cartTotal.toFixed(2)} AOA</span>
                  </div>
                  <Button onClick={handleCheckout} className=\"w-full h-14 text-lg bg-red-600 hover:bg-red-700\">
                    Finalizar Compra
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  // Step 4: Show parts in selected category
  return (
    <div className=\"min-h-screen bg-gradient-to-br from-slate-50 to-slate-100\">
      <header className=\"bg-white shadow-md border-b sticky top-0 z-50\">
        <div className=\"max-w-7xl mx-auto px-4 py-4\">
          <div className=\"flex justify-between items-center\">
            <div className=\"flex items-center gap-3\">
              <img src=\"https://customer-assets.emergentagent.com/job_motorspare-market/artifacts/4kzj2l9t_Bankada_logo.jpg\" alt=\"BANKADA\" className=\"h-10\" />
              <div>
                <h1 className=\"text-xl font-bold\">BANKADA</h1>
                <p className=\"text-xs text-slate-600\">{selectedCar.car_name} • {CATEGORIES.find(c => c.id === selectedCategory)?.name}</p>
              </div>
            </div>
            <div className=\"flex gap-3\">
              <Button onClick={() => setSelectedCategory(null)} variant=\"outline\" size=\"sm\">← Categorias</Button>
              <Button onClick={() => setShowCart(true)} className=\"bg-red-600 hover:bg-red-700 relative\">
                🛒 {cart.length > 0 && <span className=\"absolute -top-2 -right-2 bg-yellow-500 text-black text-xs w-6 h-6 rounded-full flex items-center justify-center font-bold\">{cart.length}</span>}
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className=\"max-w-7xl mx-auto px-4 py-8\">
        <h2 className=\"text-2xl font-bold text-slate-800 mb-6\">
          {CATEGORIES.find(c => c.id === selectedCategory)?.icon} {language === \"pt\" ? CATEGORIES.find(c => c.id === selectedCategory)?.name : CATEGORIES.find(c => c.id === selectedCategory)?.nameEn}
        </h2>

        {parts.length === 0 ? (
          <div className=\"text-center py-20\">
            <div className=\"text-6xl mb-4\">😔</div>
            <p className=\"text-xl text-slate-600\">Nenhuma peça disponível nesta categoria para o seu carro</p>
            <Button onClick={() => setSelectedCategory(null)} className=\"mt-6\" variant=\"outline\">
              Tentar outra categoria
            </Button>
          </div>
        ) : (
          <div className=\"grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6\">
            {parts.map((part) => (
              <Card key={part.id} className=\"overflow-hidden hover:shadow-xl transition-shadow\">
                <div className=\"relative h-48\">
                  <img src={part.images[0]} alt={part.title} className=\"w-full h-full object-cover\" />
                  <div className=\"absolute top-3 right-3 bg-red-600 text-white px-3 py-1 rounded-full font-bold\">
                    {part.price} AOA
                  </div>
                </div>
                <div className=\"p-4\">
                  <h3 className=\"font-bold text-lg mb-2\">{part.title}</h3>
                  <p className=\"text-sm text-slate-600 mb-4 line-clamp-2\">{part.description}</p>
                  <Button onClick={() => addToCart(part)} className=\"w-full bg-red-600 hover:bg-red-700 h-12 text-lg\">
                    ➕ Adicionar ao Carrinho
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>

      {/* Cart Modal */}
      <Dialog open={showCart} onOpenChange={setShowCart}>
        <DialogContent className=\"max-w-3xl max-h-[90vh] overflow-y-auto\">
          <DialogHeader>
            <DialogTitle>🛒 Carrinho</DialogTitle>
          </DialogHeader>
          {cart.length === 0 ? (
            <div className=\"text-center py-12\"><p className=\"text-slate-500 text-lg\">Carrinho vazio</p></div>
          ) : (
            <div className=\"space-y-4\">
              {cart.map((item) => (
                <div key={item.id} className=\"flex items-center gap-4 p-4 border rounded-lg\">
                  <img src={item.images[0]} alt={item.title} className=\"w-20 h-20 object-cover rounded\" />
                  <div className=\"flex-1\">
                    <h3 className=\"font-semibold\">{item.title}</h3>
                    <p className=\"text-sm text-slate-600\">{item.car_model}</p>
                    <p className=\"font-bold text-red-600\">{item.price} AOA</p>
                  </div>
                  <div className=\"flex items-center gap-2\">
                    <Button size=\"sm\" variant=\"outline\" onClick={() => updateQuantity(item.id, -1)}>-</Button>
                    <span className=\"w-8 text-center font-semibold\">{item.quantity}</span>
                    <Button size=\"sm\" variant=\"outline\" onClick={() => updateQuantity(item.id, 1)}>+</Button>
                  </div>
                  <Button size=\"sm\" variant=\"outline\" className=\"text-red-600\" onClick={() => removeFromCart(item.id)}>🗑️</Button>
                </div>
              ))}
              <div className=\"border-t pt-4\">
                <div className=\"flex justify-between text-xl font-bold mb-4\">
                  <span>Total:</span>
                  <span className=\"text-red-600\">{cartTotal.toFixed(2)} AOA</span>
                </div>
                <Button onClick={handleCheckout} className=\"w-full h-14 text-lg bg-red-600 hover:bg-red-700\">
                  Finalizar Compra
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default BuyerMarketplaceNew;
