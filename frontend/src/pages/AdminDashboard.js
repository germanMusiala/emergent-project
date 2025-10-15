import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import axios from "axios";
import { API, translations } from "@/App";

const AdminDashboard = ({ user, onLogout, language, toggleLanguage, token }) => {
  const [stats, setStats] = useState(null);
  const [pendingParts, setPendingParts] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [advertisements, setAdvertisements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [adForm, setAdForm] = useState({ title: "", url: "", image: "" });
  const t = translations[language];

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    try {
      const [statsRes, partsRes, usersRes] = await Promise.all([
        axios.get(`${API}/admin/stats`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get(`${API}/car-parts?status=pending`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get(`${API}/admin/users`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);
      setStats(statsRes.data);
      setPendingParts(partsRes.data);
      setAllUsers(usersRes.data);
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
              <h1 className="text-xl font-bold text-slate-800">{t.admin} {t.dashboard}</h1>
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
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="p-6 bg-gradient-to-br from-blue-50 to-white border-0 shadow-md" data-testid="total-users-card">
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

          <Card className="p-6 bg-gradient-to-br from-green-50 to-white border-0 shadow-md" data-testid="total-parts-card">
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

          <Card className="p-6 bg-gradient-to-br from-amber-50 to-white border-0 shadow-md" data-testid="pending-parts-card">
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

          <Card className="p-6 bg-gradient-to-br from-purple-50 to-white border-0 shadow-md" data-testid="held-amount-card">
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
        <Card className="p-6 shadow-md" data-testid="pending-approvals-section">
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
                <div key={part.id} className="flex items-start gap-4 p-4 border border-slate-200 rounded-lg hover:bg-slate-50" data-testid={`pending-part-${part.id}`}>
                  <img
                    src={part.images[0] || "https://via.placeholder.com/100"}
                    alt={part.title}
                    className="w-24 h-24 object-cover rounded-lg"
                  />
                  <div className="flex-1">
                    <h3 className="font-semibold text-slate-800">{part.title}</h3>
                    <p className="text-sm text-slate-600 mt-1">{part.description}</p>
                    <div className="flex items-center gap-4 mt-2 text-sm">
                      <span className="text-slate-600"><strong>{t.carModel}:</strong> {part.car_model}</span>
                      <span className="text-slate-600"><strong>{t.partType}:</strong> {part.part_type}</span>
                      <span className="text-slate-600"><strong>{t.price}:</strong> {part.price} AOA</span>
                      <span className="text-slate-600"><strong>{t.quality}:</strong> {(part.quality_score * 100).toFixed(0)}%</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-2">By: {part.store_owner_name}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      onClick={() => handleApproval(part.id, "approved")}
                      className="bg-green-600 hover:bg-green-700 text-white"
                      data-testid={`approve-btn-${part.id}`}
                    >
                      {t.approve}
                    </Button>
                    <Button
                      onClick={() => handleApproval(part.id, "rejected")}
                      variant="outline"
                      className="text-red-600 hover:text-red-700 border-red-300"
                      data-testid={`reject-btn-${part.id}`}
                    >
                      {t.reject}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </main>
    </div>
  );
};

export default AdminDashboard;