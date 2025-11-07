import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import axios from "axios";
import { API, translations } from "@/App";
import PartRequestsModal from "@/components/PartRequestsModal";

const StoreOwnerDashboard = ({ user, onLogout, language, toggleLanguage, token }) => {
  const [myParts, setMyParts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingPart, setEditingPart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showPartRequests, setShowPartRequests] = useState(false);
  const [formData, setFormData] = useState({
    car_brand: "",
    car_model: "",
    part_type: "",
    category: "Other",
    title: "",
    description: "",
    price: ""
  });
  const [images, setImages] = useState([]);
  const t = translations[language];

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [partsRes, transRes] = await Promise.all([
        axios.get(`${API}/car-parts?store_owner_id=${user.id}`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get(`${API}/transactions?store_owner_id=${user.id}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);
      setMyParts(partsRes.data);
      setTransactions(transRes.data);
    } catch (error) {
      toast.error("Failed to fetch data");
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = (e) => {
    const files = Array.from(e.target.files);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImages((prev) => [...prev, reader.result]);
      };
      reader.readAsDataURL(file);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (images.length < 3) {
      toast.error("Por favor carregue no mínimo 3 imagens da peça em diferentes ângulos!");
      return;
    }

    try {
      const imagesString = images.join("|||");
      const formDataToSend = new URLSearchParams();
      formDataToSend.append('car_brand', formData.car_brand);
      formDataToSend.append('car_model', formData.car_model);
      formDataToSend.append('part_type', formData.part_type);
      formDataToSend.append('category', formData.category || 'Other');
      formDataToSend.append('title', formData.title);
      formDataToSend.append('description', formData.description);
      formDataToSend.append('price', formData.price);
      formDataToSend.append('images', imagesString);
      
      await axios.post(
        `${API}/car-parts`,
        formDataToSend,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/x-www-form-urlencoded"
          }
        }
      );
      
      toast.success("Part added successfully! Awaiting approval.");
      setShowAddModal(false);
      setFormData({
        car_brand: "",
        car_model: "",
        part_type: "",
        category: "Other",
        title: "",
        description: "",
        price: ""
      });
      setImages([]);
      fetchData();
    } catch (error) {
      toast.error("Failed to add part");
    }
  };

  const totalEarnings = transactions.reduce((sum, t) => sum + t.amount, 0);
  const releasedEarnings = transactions.filter(t => t.status === "released").reduce((sum, t) => sum + t.amount, 0);
  const heldEarnings = transactions.filter(t => t.status === "held").reduce((sum, t) => sum + t.amount, 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <img 
              src="https://customer-assets.emergentagent.com/job_motorspare-market/artifacts/4kzj2l9t_Bankada_logo.jpg" 
              alt="BANKADA" 
              className="h-10 w-auto object-contain"
            />
            <div>
              <h1 className="text-xl font-bold text-slate-800">{t.storeOwner} {t.dashboard}</h1>
              <p className="text-xs text-slate-600">{user.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button 
              onClick={() => setShowPartRequests(true)}
              className="bg-purple-600 hover:bg-purple-700"
            >
              📋 Pedidos de Peças
            </Button>
            <Button onClick={toggleLanguage} variant="outline" data-testid="language-toggle-btn">
              {language === "en" ? "🇵🇹 PT" : "🇬🇧 EN"}
            </Button>
            <Button onClick={onLogout} variant="outline" className="text-red-600 hover:text-red-700" data-testid="logout-btn">
              {t.logout}
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="p-6 bg-gradient-to-br from-blue-50 to-white border-0 shadow-md" data-testid="total-earnings-card">
            <p className="text-sm font-medium text-slate-600">Total {t.earnings}</p>
            <h3 className="text-3xl font-bold text-blue-600 mt-2">{totalEarnings.toFixed(2)} AOA</h3>
          </Card>
          <Card className="p-6 bg-gradient-to-br from-green-50 to-white border-0 shadow-md" data-testid="released-earnings-card">
            <p className="text-sm font-medium text-slate-600">{t.released} {t.earnings}</p>
            <h3 className="text-3xl font-bold text-green-600 mt-2">{releasedEarnings.toFixed(2)} AOA</h3>
          </Card>
          <Card className="p-6 bg-gradient-to-br from-amber-50 to-white border-0 shadow-md" data-testid="held-earnings-card">
            <p className="text-sm font-medium text-slate-600">{t.held} {t.earnings}</p>
            <h3 className="text-3xl font-bold text-amber-600 mt-2">{heldEarnings.toFixed(2)} AOA</h3>
          </Card>
        </div>

        {/* My Parts */}
        <Card className="p-6 shadow-md mb-8" data-testid="my-parts-section">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-slate-800">{t.myParts}</h2>
            <Button
              onClick={() => setShowAddModal(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white"
              data-testid="add-part-btn"
            >
              + {t.addPart}
            </Button>
          </div>

          {myParts.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <p>No parts added yet</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {myParts.map((part) => (
                <Card key={part.id} className="overflow-hidden hover:shadow-lg transition-shadow" data-testid={`part-card-${part.id}`}>
                  <img
                    src={part.images[0] || "https://via.placeholder.com/300"}
                    alt={part.title}
                    className="w-full h-48 object-cover"
                  />
                  <div className="p-4">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-semibold text-slate-800">{part.title}</h3>
                      <span className={`badge badge-${part.status}`}>{t[part.status]}</span>
                    </div>
                    <p className="text-sm text-slate-600 mb-3 line-clamp-2">{part.description}</p>
                    <div className="text-sm text-slate-600 space-y-1 mb-3">
                      <p><strong>Marca:</strong> {part.car_brand || 'N/A'}</p>
                      <p><strong>Modelo:</strong> {part.car_model}</p>
                      <p><strong>Tipo:</strong> {part.part_type}</p>
                      <p className="text-lg font-bold text-blue-600 mt-2">{part.price} AOA</p>
                    </div>
                    <Button
                      onClick={async () => {
                        if (window.confirm('Tem certeza que deseja excluir esta peça?')) {
                          try {
                            await axios.delete(`${API}/car-parts/${part.id}`, {
                              headers: { Authorization: `Bearer ${token}` }
                            });
                            toast.success("Peça excluída com sucesso!");
                            fetchData();
                          } catch (error) {
                            toast.error("Erro ao excluir peça");
                          }
                        }
                      }}
                      variant="outline"
                      className="w-full text-red-600 hover:text-red-700 border-red-300"
                      size="sm"
                    >
                      🗑️ Excluir Peça
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </Card>

        {/* Transactions */}
        <Card className="p-6 shadow-md" data-testid="transactions-section">
          <h2 className="text-xl font-bold text-slate-800 mb-6">{t.transactions}</h2>
          {transactions.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <p>No transactions yet</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4 text-slate-700">Order ID</th>
                    <th className="text-left py-3 px-4 text-slate-700">Amount</th>
                    <th className="text-left py-3 px-4 text-slate-700">{t.status}</th>
                    <th className="text-left py-3 px-4 text-slate-700">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((txn) => (
                    <tr key={txn.id} className="border-b hover:bg-slate-50" data-testid={`transaction-${txn.id}`}>
                      <td className="py-3 px-4 text-slate-600">{txn.order_id.slice(0, 8)}...</td>
                      <td className="py-3 px-4 font-semibold text-slate-800">{txn.amount.toFixed(2)} AOA</td>
                      <td className="py-3 px-4">
                        <span className={`badge badge-${txn.status}`}>{t[txn.status]}</span>
                      </td>
                      <td className="py-3 px-4 text-slate-600">{new Date(txn.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </main>

      {/* Add Part Modal */}
      <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="add-part-modal">
          <DialogHeader>
            <DialogTitle>{t.addPart}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="car_brand" className="text-base font-semibold">1. Marca do Carro (Car Brand) *</Label>
              <Input
                id="car_brand"
                value={formData.car_brand}
                onChange={(e) => setFormData({ ...formData, car_brand: e.target.value })}
                placeholder="Ex: Toyota, Honda, BMW, Mercedes"
                required
                className="h-11 mt-2"
                data-testid="car-brand-input"
              />
            </div>
            <div>
              <Label htmlFor="car_model" className="text-base font-semibold">2. Modelo do Carro (Car Model) *</Label>
              <Input
                id="car_model"
                value={formData.car_model}
                onChange={(e) => setFormData({ ...formData, car_model: e.target.value })}
                placeholder="Ex: Corolla 2020, Civic 2019, X5 2021"
                required
                className="h-11 mt-2"
                data-testid="car-model-input"
              />
            </div>
            <div>
              <Label htmlFor="part_type" className="text-base font-semibold">3. Tipo de Peça (Part Type) *</Label>
              <Input
                id="part_type"
                value={formData.part_type}
                onChange={(e) => setFormData({ ...formData, part_type: e.target.value })}
                placeholder="Ex: Radiador, Filtro de Óleo, Pneu"
                required
                className="h-11 mt-2"
                data-testid="part-type-input"
              />
            </div>
            <div>
              <Label htmlFor="category" className="text-base font-semibold">4. Categoria *</Label>
              <select
                id="category"
                value={formData.category || "Other"}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-3 py-2.5 h-11 border border-slate-300 rounded-md mt-2"
                required
              >
                <option value="">-- Selecione uma categoria --</option>
                <option value="Cooling">❄️ Sistema de Arrefecimento</option>
                <option value="Engine">⚙️ Motor</option>
                <option value="Brakes">🛑 Travões</option>
                <option value="Tires">⭕ Pneus</option>
                <option value="Electrical">⚡ Sistema Elétrico</option>
                <option value="Body">🚗 Carroçaria</option>
                <option value="Maintenance">🔧 Kits de Manutenção</option>
                <option value="Other">📦 Outros</option>
              </select>
            </div>
            <div>
              <Label htmlFor="title" className="text-base font-semibold">5. Título (Title) *</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Ex: Radiador Alumínio para Toyota Corolla"
                required
                className="h-11 mt-2"
                data-testid="title-input"
              />
            </div>
            <div>
              <Label htmlFor="description" className="text-base font-semibold">6. Descrição (Description) *</Label>
              <textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Descreva a peça em detalhe: estado, compatibilidade, garantia, etc."
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-md min-h-[120px] mt-2"
                data-testid="description-input"
              />
            </div>
            <div>
              <Label htmlFor="price" className="text-base font-semibold">7. Preço (Price) - AOA *</Label>
              <Input
                id="price"
                type="number"
                step="0.01"
                min="0"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                placeholder="Ex: 15000.00"
                required
                className="h-11 mt-2"
                data-testid="price-input"
              />
            </div>
            <div>
              <Label htmlFor="images" className="text-base font-semibold">8. Imagens (Images) - MÍNIMO 3 FOTOS *</Label>
              <div className="bg-blue-50 border-2 border-blue-300 rounded-lg p-4 mb-3">
                <p className="text-sm text-blue-800 font-semibold mb-2">📸 Requisitos de Imagens:</p>
                <ul className="text-sm text-blue-700 space-y-1 list-disc list-inside">
                  <li><strong>Mínimo 3 fotos</strong> em ângulos diferentes</li>
                  <li>Foto frontal da peça</li>
                  <li>Foto lateral ou traseira</li>
                  <li>Foto de detalhe importante</li>
                  <li>Sistema irá ajustar qualidade automaticamente</li>
                </ul>
              </div>
              <input
                id="images"
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageUpload}
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
                data-testid="images-input"
              />
              <div className="mt-2">
                <span className={`text-sm font-semibold ${images.length >= 3 ? 'text-green-600' : 'text-red-600'}`}>
                  {images.length} / 3 imagens (mínimo)
                </span>
              </div>
              {images.length > 0 && (
                <div className="grid grid-cols-3 gap-3 mt-3">
                  {images.map((img, idx) => (
                    <div key={idx} className="relative">
                      <img src={img} alt={`Preview ${idx + 1}`} className="w-full h-32 object-cover rounded border-2 border-slate-300" />
                      <div className="absolute top-2 left-2 bg-black/70 text-white px-2 py-1 rounded text-xs font-bold">
                        Foto {idx + 1}
                      </div>
                      <button
                        type="button"
                        onClick={() => setImages(images.filter((_, i) => i !== idx))}
                        className="absolute -top-2 -right-2 bg-red-600 text-white rounded-full w-7 h-7 flex items-center justify-center text-sm hover:bg-red-700 font-bold"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white" data-testid="submit-part-btn">
              {t.addPart}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Part Requests Modal */}
      <PartRequestsModal
        open={showPartRequests}
        onClose={() => setShowPartRequests(false)}
        token={token}
        userRole="store_owner"
      />
    </div>
  );
};

export default StoreOwnerDashboard;