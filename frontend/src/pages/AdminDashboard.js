import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import axios from "axios";
import { API, translations } from "@/App";

const AdminDashboard = ({ user, onLogout, language, toggleLanguage, token }) => {
  const [stats, setStats] = useState(null);
  const [pendingParts, setPendingParts] = useState([]);
  const [allParts, setAllParts] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [advertisements, setAdvertisements] = useState([]);
  const [settings, setSettings] = useState({ heroImage: "", primaryColor: "#dc2626" });
  const [loading, setLoading] = useState(true);
  const [adForm, setAdForm] = useState({ title: "", url: "", image: "" });
  const [showAdModal, setShowAdModal] = useState(false);
  const [activeTab, setActiveTab] = useState("dashboard");
  const t = translations[language];

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [statsRes, partsRes, usersRes, allPartsRes, transRes, adsRes, settingsRes] = await Promise.all([
        axios.get(`${API}/admin/stats`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API}/car-parts?status=pending`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API}/admin/users`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API}/car-parts`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API}/transactions`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API}/admin/advertisements`, { headers: { Authorization: `Bearer ${token}` } }).catch(() => ({ data: [] })),
        axios.get(`${API}/admin/settings`, { headers: { Authorization: `Bearer ${token}` } }).catch(() => ({ data: { heroImage: "", primaryColor: "#dc2626" } }))
      ]);
      setStats(statsRes.data);
      setPendingParts(partsRes.data);
      setAllUsers(usersRes.data);
      setAllParts(allPartsRes.data);
      setTransactions(transRes.data);
      setAdvertisements(adsRes.data);
      setSettings(settingsRes.data);
    } catch (error) {
      toast.error("Failed to fetch data");
    } finally {
      setLoading(false);
    }
  };

  const handleApproval = async (partId, status) => {
    try {
      await axios.patch(`${API}/car-parts/${partId}/status?status=${status}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success(`Part ${status}!`);
      fetchData();
    } catch (error) {
      toast.error("Failed to update status");
    }
  };

  const handleAddAdvertisement = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/admin/advertisements`, adForm, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Anúncio adicionado!");
      setShowAdModal(false);
      setAdForm({ title: "", url: "", image: "" });
      fetchData();
    } catch (error) {
      toast.error("Erro ao adicionar anúncio");
    }
  };

  const deleteAdvertisement = async (adId) => {
    try {
      await axios.delete(`${API}/admin/advertisements/${adId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Anúncio removido!");
      fetchData();
    } catch (error) {
      toast.error("Erro ao remover anúncio");
    }
  };

  const updateSettings = async (newSettings) => {
    try {
      await axios.patch(`${API}/admin/settings`, newSettings, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Configurações atualizadas!");
      fetchData();
    } catch (error) {
      toast.error("Erro ao atualizar configurações");
    }
  };

  const buyers = allUsers.filter(u => u.role === "buyer");
  const storeOwners = allUsers.filter(u => u.role === "store_owner");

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
            <div className="bankada-logo-container">
              <img 
                src="https://customer-assets.emergentagent.com/job_motorspare-market/artifacts/4kzj2l9t_Bankada_logo.jpg" 
                alt="BANKADA" 
                className="bankada-logo-image-compact"
              />
              <p className="bankada-tagline-compact">Mercado Digital de Peças Auto</p>
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-700">{t.admin} {t.dashboard}</p>
              <p className="text-xs text-slate-600">{user.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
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
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-5 mb-8">
            <TabsTrigger value="dashboard">📊 Dashboard</TabsTrigger>
            <TabsTrigger value="users">👥 Utilizadores</TabsTrigger>
            <TabsTrigger value="parts">🔧 Peças</TabsTrigger>
            <TabsTrigger value="transactions">💰 Transações</TabsTrigger>
            <TabsTrigger value="settings">⚙️ Configurações</TabsTrigger>
          </TabsList>

          {/* Dashboard Tab */}
          <TabsContent value="dashboard">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <Card className="p-6 bg-gradient-to-br from-blue-50 to-white border-0 shadow-md">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600">Total Users</p>
                    <h3 className="text-3xl font-bold text-blue-600 mt-2">{stats?.total_users || 0}</h3>
                  </div>
                  <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                    <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                    </svg>
                  </div>
                </div>
              </Card>

              <Card className="p-6 bg-gradient-to-br from-green-50 to-white border-0 shadow-md">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600">Total Parts</p>
                    <h3 className="text-3xl font-bold text-green-600 mt-2">{stats?.total_parts || 0}</h3>
                  </div>
                  <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                    <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                    </svg>
                  </div>
                </div>
              </Card>

              <Card className="p-6 bg-gradient-to-br from-amber-50 to-white border-0 shadow-md">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600">{t.pending} {t.approve}</p>
                    <h3 className="text-3xl font-bold text-amber-600 mt-2">{stats?.pending_parts || 0}</h3>
                  </div>
                  <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center">
                    <svg className="w-6 h-6 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                </div>
              </Card>

              <Card className="p-6 bg-gradient-to-br from-purple-50 to-white border-0 shadow-md">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600">{t.held} Amount</p>
                    <h3 className="text-3xl font-bold text-purple-600 mt-2">{stats?.held_amount?.toFixed(2) || "0.00"} AOA</h3>
                  </div>
                  <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                    <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                </div>
              </Card>
            </div>

            {/* Pending Approvals */}
            <Card className="p-6 shadow-md">
              <h2 className="text-xl font-bold text-slate-800 mb-6">{t.pending} Approvals</h2>
              
              {pendingParts.length === 0 ? (
                <div className="text-center py-12 text-slate-500">
                  <svg className="w-16 h-16 mx-auto mb-4 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p>No pending approvals</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {pendingParts.map((part) => (
                    <div key={part.id} className="flex items-start gap-4 p-4 border border-slate-200 rounded-lg hover:bg-slate-50">
                      <img src={part.images[0]} alt={part.title} className="w-24 h-24 object-cover rounded-lg" />
                      <div className="flex-1">
                        <h3 className="font-semibold text-slate-800">{part.title}</h3>
                        <p className="text-sm text-slate-600 mt-1">{part.description}</p>
                        <div className="flex items-center gap-4 mt-2 text-sm">
                          <span><strong>Marca:</strong> {part.car_brand}</span>
                          <span><strong>Modelo:</strong> {part.car_model}</span>
                          <span><strong>Preço:</strong> {part.price} AOA</span>
                          <span><strong>Qualidade:</strong> {(part.quality_score * 100).toFixed(0)}%</span>
                        </div>
                        <p className="text-xs text-slate-500 mt-2">Por: {part.store_owner_name}</p>
                      </div>
                      <div className="flex gap-2">
                        <Button onClick={() => handleApproval(part.id, "approved")} className="bg-green-600 hover:bg-green-700">
                          {t.approve}
                        </Button>
                        <Button onClick={() => handleApproval(part.id, "rejected")} variant="outline" className="text-red-600 border-red-300">
                          {t.reject}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </TabsContent>

          {/* Users Tab */}
          <TabsContent value="users">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Buyers */}
              <Card className="p-6 shadow-md">
                <h2 className="text-xl font-bold text-slate-800 mb-4">👤 Compradores ({buyers.length})</h2>
                <div className="space-y-3 max-h-[600px] overflow-y-auto">
                  {buyers.map((buyer) => (
                    <div key={buyer.id} className="p-4 border border-slate-200 rounded-lg hover:bg-slate-50">
                      <h3 className="font-semibold text-slate-800">{buyer.name}</h3>
                      <p className="text-sm text-slate-600">📞 {buyer.phone}</p>
                      <p className="text-xs text-slate-500 mt-1">Registado: {new Date(buyer.created_at).toLocaleDateString()}</p>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Store Owners */}
              <Card className="p-6 shadow-md">
                <h2 className="text-xl font-bold text-slate-800 mb-4">🏪 Proprietários de Lojas ({storeOwners.length})</h2>
                <div className="space-y-3 max-h-[600px] overflow-y-auto">
                  {storeOwners.map((owner) => {
                    const ownerParts = allParts.filter(p => p.store_owner_id === owner.id);
                    return (
                      <div key={owner.id} className="p-4 border border-slate-200 rounded-lg hover:bg-slate-50">
                        <h3 className="font-semibold text-slate-800">{owner.name}</h3>
                        <p className="text-sm text-slate-600">📞 {owner.phone}</p>
                        <p className="text-sm text-blue-600 font-semibold mt-1">📦 {ownerParts.length} peças</p>
                        <p className="text-xs text-slate-500">Registado: {new Date(owner.created_at).toLocaleDateString()}</p>
                      </div>
                    );
                  })}
                </div>
              </Card>
            </div>
          </TabsContent>

          {/* Parts Tab */}
          <TabsContent value="parts">
            <Card className="p-6 shadow-md">
              <h2 className="text-xl font-bold text-slate-800 mb-6">Todas as Peças ({allParts.length})</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {allParts.map((part) => (
                  <Card key={part.id} className="p-4 hover:shadow-lg">
                    <img src={part.images[0]} alt={part.title} className="w-full h-32 object-cover rounded mb-3" />
                    <h3 className="font-semibold text-sm">{part.title}</h3>
                    <p className="text-xs text-slate-600">{part.car_brand} {part.car_model}</p>
                    <div className="flex justify-between items-center mt-2">
                      <span className={`badge badge-${part.status} text-xs`}>{part.status}</span>
                      <span className="font-bold text-blue-600">{part.price} AOA</span>
                    </div>
                  </Card>
                ))}
              </div>
            </Card>
          </TabsContent>

          {/* Transactions Tab */}
          <TabsContent value="transactions">
            <Card className="p-6 shadow-md">
              <h2 className="text-xl font-bold text-slate-800 mb-6">Todas as Transações ({transactions.length})</h2>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-3 px-4">Proprietário</th>
                      <th className="text-left py-3 px-4">Pedido ID</th>
                      <th className="text-left py-3 px-4">Valor</th>
                      <th className="text-left py-3 px-4">Status</th>
                      <th className="text-left py-3 px-4">Data</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((txn) => (
                      <tr key={txn.id} className="border-b hover:bg-slate-50">
                        <td className="py-3 px-4">{txn.store_owner_name}</td>
                        <td className="py-3 px-4 text-slate-600 text-sm">{txn.order_id.slice(0, 8)}...</td>
                        <td className="py-3 px-4 font-semibold">{txn.amount.toFixed(2)} AOA</td>
                        <td className="py-3 px-4"><span className={`badge badge-${txn.status}`}>{txn.status}</span></td>
                        <td className="py-3 px-4 text-slate-600 text-sm">{new Date(txn.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings">
            <div className="space-y-6">
              {/* Theme Settings */}
              <Card className="p-6 shadow-md">
                <h2 className="text-xl font-bold text-slate-800 mb-6">🎨 Configurações de Tema</h2>
                <div className="space-y-4">
                  <div>
                    <Label>Cor Primária do Site</Label>
                    <div className="flex gap-3 mt-2">
                      <input
                        type="color"
                        value={settings.primaryColor}
                        onChange={(e) => setSettings({ ...settings, primaryColor: e.target.value })}
                        className="w-20 h-12 rounded cursor-pointer"
                      />
                      <Input value={settings.primaryColor} readOnly className="flex-1" />
                      <Button onClick={() => updateSettings({ primaryColor: settings.primaryColor })} className="bg-blue-600">
                        Atualizar Cor
                      </Button>
                    </div>
                  </div>
                  <div>
                    <Label>Imagem Hero (URL)</Label>
                    <div className="flex gap-3 mt-2">
                      <Input
                        value={settings.heroImage}
                        onChange={(e) => setSettings({ ...settings, heroImage: e.target.value })}
                        placeholder="https://..."
                        className="flex-1"
                      />
                      <Button onClick={() => updateSettings({ heroImage: settings.heroImage })} className="bg-blue-600">
                        Atualizar Imagem
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>

              {/* Advertisement Management */}
              <Card className="p-6 shadow-md">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-bold text-slate-800">📢 Gestão de Anúncios</h2>
                  <Button onClick={() => setShowAdModal(true)} className="bg-green-600 hover:bg-green-700">
                    + Adicionar Anúncio
                  </Button>
                </div>
                
                {advertisements.length === 0 ? (
                  <div className="text-center py-12 text-slate-500">
                    <p>Nenhum anúncio publicado</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {advertisements.map((ad) => (
                      <div key={ad.id} className="flex items-center gap-4 p-4 border border-slate-200 rounded-lg">
                        <img src={ad.image} alt={ad.title} className="w-32 h-20 object-cover rounded" />
                        <div className="flex-1">
                          <h3 className="font-semibold">{ad.title}</h3>
                          <a href={ad.url} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline">{ad.url}</a>
                        </div>
                        <Button onClick={() => deleteAdvertisement(ad.id)} variant="outline" className="text-red-600">
                          🗑️ Remover
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </main>

      {/* Add Advertisement Modal */}
      <Dialog open={showAdModal} onOpenChange={setShowAdModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Adicionar Novo Anúncio</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddAdvertisement} className="space-y-4">
            <div>
              <Label>Título do Anúncio</Label>
              <Input
                value={adForm.title}
                onChange={(e) => setAdForm({ ...adForm, title: e.target.value })}
                placeholder="Ex: Promoção de Pneus"
                required
              />
            </div>
            <div>
              <Label>URL do Link</Label>
              <Input
                value={adForm.url}
                onChange={(e) => setAdForm({ ...adForm, url: e.target.value })}
                placeholder="https://..."
                required
              />
            </div>
            <div>
              <Label>Imagem do Anúncio (URL ou Upload)</Label>
              <Input
                value={adForm.image}
                onChange={(e) => setAdForm({ ...adForm, image: e.target.value })}
                placeholder="https://... ou base64"
                required
              />
              {adForm.image && (
                <img src={adForm.image} alt="Preview" className="mt-3 w-full h-32 object-cover rounded" />
              )}
            </div>
            <Button type="submit" className="w-full bg-green-600 hover:bg-green-700">
              Publicar Anúncio
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminDashboard;