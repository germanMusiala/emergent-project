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
    price: "",
    quality: "Primeira Linha" // NEW: Default quality
  });
  const [images, setImages] = useState([]);
  const t = translations[language];

  const qualityOptions = [
    { value: "Genuína", label: "Genuína - Original/OEM", color: "bg-green-100 text-green-800" },
    { value: "Primeira Linha", label: "Primeira Linha - Alta qualidade", color: "bg-blue-100 text-blue-800" },
    { value: "Segunda Linha", label: "Segunda Linha - Acessível", color: "bg-yellow-100 text-yellow-800" },
    { value: "Ocasião", label: "Ocasião - Usada", color: "bg-gray-100 text-gray-800" }
  ];

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [partsRes, transactionsRes] = await Promise.all([
        axios.get(`${API}/api/store-owner/my-parts`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get(`${API}/api/store-owner/transactions`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);
      setMyParts(partsRes.data);
      setTransactions(transactionsRes.data);
    } catch (error) {
      toast.error("Failed to fetch data");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (images.length < 3) {
      toast.error("Please upload at least 3 images");
      return;
    }

    const data = new FormData();
    Object.keys(formData).forEach(key => data.append(key, formData[key]));
    images.forEach(img => data.append('images', img));

    try {
      await axios.post(`${API}/api/store-owner/parts`, data, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });
      toast.success("Part added successfully! Awaiting approval.");
      setShowAddModal(false);
      setFormData({
        car_brand: "",
        car_model: "",
        part_type: "",
        category: "Other",
        title: "",
        description: "",
        price: "",
        quality: "Primeira Linha"
      });
      setImages([]);
      fetchData();
    } catch (error) {
      toast.error("Failed to add part");
    }
  };

  const totalEarnings = transactions.reduce((sum, t) => sum + t.amount, 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="bg-gradient-to-r from-red-600 to-red-700 text-white shadow-xl">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex justify-between items-center">
            <div className="bankada-logo-container">
              <div className="flex items-center gap-3">
                <img 
                  src="https://customer-assets.emergentagent.com/job_motorspare-market/artifacts/4kzj2l9t_Bankada_logo.jpg" 
                  alt="BANKADA" 
                  className="bankada-logo-image-compact"
                  style={{filter: 'drop-shadow(0 4px 8px rgba(255,255,255,0.3))'}}
                />
              </div>
              <p className="bankada-tagline-compact text-red-50">Mercado Digital de Peças Auto</p>
            </div>
            <div>
              <h1 className="text-2xl font-bold">{t.storeOwnerDashboard}</h1>
              <p className="text-red-100 mt-1">Welcome, {user?.name}</p>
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
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="p-6 bg-white shadow-lg hover:shadow-xl transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-600 text-sm font-medium">{t.myParts}</p>
                <h3 className="text-3xl font-bold text-slate-900 mt-2">{myParts.length}</h3>
              </div>
              <div className="bg-blue-100 p-4 rounded-full">
                <span className="text-3xl">📦</span>
              </div>
            </div>
          </Card>

          <Card className="p-6 bg-white shadow-lg hover:shadow-xl transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-600 text-sm font-medium">{t.orders}</p>
                <h3 className="text-3xl font-bold text-slate-900 mt-2">{transactions.length}</h3>
              </div>
              <div className="bg-green-100 p-4 rounded-full">
                <span className="text-3xl">📋</span>
              </div>
            </div>
          </Card>

          <Card className="p-6 bg-white shadow-lg hover:shadow-xl transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-600 text-sm font-medium">{t.earnings}</p>
                <h3 className="text-3xl font-bold text-blue-600 mt-2">{totalEarnings.toFixed(2)} AOA</h3>
              </div>
              <div className="bg-yellow-100 p-4 rounded-full">
                <span className="text-3xl">💰</span>
              </div>
            </div>
          </Card>
        </div>

        {/* My Parts Section */}
        <Card className="p-6 bg-white shadow-lg">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-slate-900">{t.myParts}</h2>
            <Button onClick={() => setShowAddModal(true)} className="bg-red-600 hover:bg-red-700">
              + {t.addPart}
            </Button>
          </div>

          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto"></div>
              <p className="text-slate-600 mt-4">Loading...</p>
            </div>
          ) : myParts.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-slate-600 text-lg">No parts listed yet. Add your first part!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {myParts.map(part => (
                <Card key={part.id} className="p-4 hover:shadow-lg transition-shadow">
                  {part.images && part.images.length > 0 && (
                    <img src={part.images[0]} alt={part.title} className="w-full h-32 object-cover rounded-lg mb-3" />
                  )}
                  <h3 className="font-bold text-lg mb-2">{part.title}</h3>
                  <div className="space-y-1 text-sm text-slate-600">
                    <p><strong>Brand:</strong> {part.car_brand}</p>
                    <p><strong>Model:</strong> {part.car_model}</p>
                    <p><strong>Price:</strong> {part.price} AOA</p>
                    {/* NEW: Display quality with color badge */}
                    {part.quality && (
                      <div className="mt-2">
                        <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                          qualityOptions.find(q => q.value === part.quality)?.color || 'bg-gray-100 text-gray-800'
                        }`}>
                          {part.quality}
                        </span>
                      </div>
                    )}
                    <p className={`font-semibold mt-2 ${
                      part.approval_status === 'approved' ? 'text-green-600' :
                      part.approval_status === 'rejected' ? 'text-red-600' :
                      'text-yellow-600'
                    }`}>
                      Status: {part.approval_status}
                    </p>
                  </div>
                  <div className="mt-4 flex gap-2">
                    <Button onClick={() => { setEditingPart(part); setShowEditModal(true); }} size="sm" variant="outline">
                      Edit
                    </Button>
                    <Button onClick={async () => {
                      if (window.confirm('Delete this part?')) {
                        try {
                          await axios.delete(`${API}/api/store-owner/parts/${part.id}`, {
                            headers: { Authorization: `Bearer ${token}` }
                          });
                          toast.success('Part deleted');
                          fetchData();
                        } catch (error) {
                          toast.error('Failed to delete');
                        }
                      }
                    }} size="sm" variant="destructive">
                      Delete
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </Card>
      </main>

      {/* Add Part Modal */}
      <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t.addPart}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Car Brand</Label>
                <Input value={formData.car_brand} onChange={e => setFormData({...formData, car_brand: e.target.value})} required />
              </div>
              <div>
                <Label>Car Model</Label>
                <Input value={formData.car_model} onChange={e => setFormData({...formData, car_model: e.target.value})} required />
              </div>
            </div>

            {/* NEW: Quality Selector */}
            <div>
              <Label className="font-semibold text-lg mb-3 block">Quality Type</Label>
              <div className="grid grid-cols-2 gap-3">
                {qualityOptions.map(option => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setFormData({...formData, quality: option.value})}
                    className={`p-4 rounded-lg border-2 text-left transition-all ${
                      formData.quality === option.value
                        ? 'border-red-600 bg-red-50'
                        : 'border-gray-200 hover:border-gray-400'
                    }`}
                  >
                    <div className="font-bold text-sm">{option.value}</div>
                    <div className="text-xs text-gray-600 mt-1">{option.label.split(' - ')[1]}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <Label>Part Type</Label>
              <Input value={formData.part_type} onChange={e => setFormData({...formData, part_type: e.target.value})} required />
            </div>

            <div>
              <Label>Title</Label>
              <Input value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} required />
            </div>

            <div>
              <Label>Description</Label>
              <Input value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} required />
            </div>

            <div>
              <Label>Price (AOA)</Label>
              <Input type="number" value={formData.price} onChange={e => setFormData({...formData, price: e.target.value})} required />
            </div>

            <div>
              <Label>Images (minimum 3)</Label>
              <Input type="file" multiple accept="image/*" onChange={e => setImages(Array.from(e.target.files))} required />
              <p className="text-sm text-slate-600 mt-1">{images.length} image(s) selected</p>
            </div>

            <Button type="submit" className="w-full bg-red-600 hover:bg-red-700 h-12 text-lg">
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