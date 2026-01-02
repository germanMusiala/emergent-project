import { useState, useEffect } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import axios from "axios";
import AdminDashboard from "@/pages/AdminDashboard";
import StoreOwnerDashboard from "@/pages/StoreOwnerDashboard";
import BuyerMarketplace from "@/pages/BuyerMarketplace";
import AuthPage from "@/pages/AuthPage";
import AdminLoginPage from "@/pages/AdminLoginPage";
import NewAdminDashboard from "@/pages/NewAdminDashboard";
import AdvertiserAuthPage from "@/pages/AdvertiserAuthPage";
import AdvertiserDashboard from "@/pages/AdvertiserDashboard";
import RiderAuthPage from "@/pages/RiderAuthPage";
import RiderDashboard from "@/pages/RiderDashboard";
import AdPreviewPage from "@/pages/AdPreviewPage";
import CarMarketplace from "@/pages/CarMarketplace";
import PrivacyPolicy from "@/pages/PrivacyPolicy";
import TermsOfService from "@/pages/TermsOfService";
import NotFoundPage from "@/pages/NotFoundPage";
import { Toaster } from "@/components/ui/sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

export const translations = {
  en: {
    appName: "BANKADA",
    welcome: "Welcome to BANKADA",
    login: "Login",
    register: "Register",
    logout: "Logout",
    phone: "Phone Number",
    password: "Password",
    name: "Full Name",
    admin: "Admin",
    storeOwner: "Store Owner",
    buyer: "Buyer",
    dashboard: "Dashboard",
    marketplace: "Marketplace",
    myParts: "My Parts",
    addPart: "Add Part",
    orders: "Orders",
    transactions: "Transactions",
    approve: "Approve",
    reject: "Reject",
    pending: "Pending",
    approved: "Approved",
    rejected: "Rejected",
    carModel: "Car Model",
    partType: "Part Type",
    title: "Title",
    description: "Description",
    price: "Price",
    images: "Images",
    quality: "Quality Score",
    status: "Status",
    buyNow: "Buy Now",
    addToCart: "Add to Cart",
    cart: "Cart",
    checkout: "Checkout",
    confirmReceipt: "Confirm Receipt",
    totalAmount: "Total Amount",
    held: "Held",
    released: "Released",
    earnings: "Earnings",
    search: "Search",
    // Rider specific
    riderDashboard: "Rider Dashboard",
    myDeliveries: "My Deliveries",
    availableDeliveries: "Available Deliveries",
    acceptDelivery: "Accept Delivery",
    markDelivered: "Mark as Delivered",
    storePickup: "Store (Pickup)",
    clientDelivery: "Client (Delivery)",
    items: "Items",
    partDetails: "Part Details",
    viewOnMap: "View on Map",
    deliveryRoute: "Delivery Route",
    gpsActive: "GPS Active",
    gpsInactive: "GPS Inactive",
    connected: "Connected",
    reconnecting: "Reconnecting...",
    activateLocation: "Activate Location",
    yourLocation: "Your Location",
    noDeliveriesAssigned: "No deliveries assigned yet",
    noDeliveriesAvailable: "No deliveries available at the moment",
    waitingConfirmation: "Waiting for buyer confirmation"
  },
  pt: {
    appName: "BANKADA",
    welcome: "Bem-vindo ao BANKADA",
    login: "Entrar",
    register: "Registrar",
    logout: "Sair",
    phone: "Número de Telefone",
    password: "Senha",
    name: "Nome Completo",
    admin: "Administrador",
    storeOwner: "Proprietário da Loja",
    buyer: "Comprador",
    dashboard: "Painel",
    marketplace: "Mercado",
    myParts: "Minhas Peças",
    addPart: "Adicionar Peça",
    orders: "Pedidos",
    transactions: "Transações",
    approve: "Aprovar",
    reject: "Rejeitar",
    pending: "Pendente",
    approved: "Aprovado",
    rejected: "Rejeitado",
    carModel: "Modelo do Carro",
    partType: "Tipo de Peça",
    title: "Título",
    description: "Descrição",
    price: "Preço",
    images: "Imagens",
    quality: "Pontuação de Qualidade",
    status: "Status",
    buyNow: "Comprar Agora",
    addToCart: "Adicionar ao Carrinho",
    cart: "Carrinho",
    checkout: "Finalizar Compra",
    confirmReceipt: "Confirmar Recebimento",
    totalAmount: "Valor Total",
    held: "Retido",
    released: "Liberado",
    earnings: "Ganhos",
    search: "Pesquisar",
    // Rider specific
    riderDashboard: "Painel do Entregador",
    myDeliveries: "Minhas Entregas",
    availableDeliveries: "Entregas Disponíveis",
    acceptDelivery: "Aceitar Entrega",
    markDelivered: "Marcar como Entregue",
    storePickup: "Loja (Recolha)",
    clientDelivery: "Cliente (Entrega)",
    items: "Itens",
    partDetails: "Detalhes das Peças",
    viewOnMap: "Ver no Mapa",
    deliveryRoute: "Rota de Entrega",
    gpsActive: "GPS Ativo",
    gpsInactive: "GPS Inativo",
    connected: "Conectado",
    reconnecting: "Reconectando...",
    activateLocation: "Ativar Localização",
    yourLocation: "Sua Localização",
    noDeliveriesAssigned: "Ainda não tem entregas atribuídas",
    noDeliveriesAvailable: "Nenhuma entrega disponível no momento",
    waitingConfirmation: "Aguardando confirmação do comprador"
  }
};

function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [language, setLanguage] = useState("en");
  const [loading, setLoading] = useState(true);
  
  // Admin-specific state
  const [adminUser, setAdminUser] = useState(null);
  const [adminToken, setAdminToken] = useState(localStorage.getItem("admin_token"));
  
  // Advertiser-specific state
  const [advertiserUser, setAdvertiserUser] = useState(null);
  const [advertiserToken, setAdvertiserToken] = useState(localStorage.getItem("advertiser_token"));
  
  // Rider-specific state
  const [riderToken, setRiderToken] = useState(localStorage.getItem("rider_token"));
  const [riderUser, setRiderUser] = useState(JSON.parse(localStorage.getItem("rider_user") || "null"));

  useEffect(() => {
    const checkAuth = async () => {
      if (token) {
        try {
          const response = await axios.get(`${API}/auth/me`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          setUser(response.data);
          setLanguage(response.data.language_preference || "en");
        } catch (error) {
          localStorage.removeItem("token");
          setToken(null);
        }
      }
      
      // Check admin auth
      if (adminToken) {
        const storedUser = localStorage.getItem("admin_user");
        if (storedUser) {
          setAdminUser(JSON.parse(storedUser));
        }
      }
      
      // Check advertiser auth
      if (advertiserToken) {
        const storedUser = localStorage.getItem("advertiser_user");
        if (storedUser) {
          setAdvertiserUser(JSON.parse(storedUser));
        }
      }
      
      setLoading(false);
    };
    checkAuth();
  }, [token, adminToken, advertiserToken]);

  const handleLogin = (token, userData) => {
    setToken(token);
    setUser(userData);
    localStorage.setItem("token", token);
    setLanguage(userData.language_preference || "en");
  };

  const handleAdminLogin = (userData, token) => {
    setAdminToken(token);
    setAdminUser(userData);
    localStorage.setItem("admin_token", token);
    localStorage.setItem("admin_user", JSON.stringify(userData));
    // Set session expiry to 30 minutes
    const expiryTime = Date.now() + (30 * 60 * 1000);
    localStorage.setItem("admin_session_expiry", expiryTime.toString());
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem("token");
  };

  const handleAdminLogout = () => {
    setAdminToken(null);
    setAdminUser(null);
    localStorage.removeItem("admin_token");
    localStorage.removeItem("admin_user");
    localStorage.removeItem("admin_session_expiry");
  };

  const handleAdvertiserLogin = (userData, token) => {
    setAdvertiserToken(token);
    setAdvertiserUser(userData);
  };

  const handleAdvertiserLogout = () => {
    setAdvertiserToken(null);
    setAdvertiserUser(null);
    localStorage.removeItem("advertiser_token");
    localStorage.removeItem("advertiser_user");
  };
  
  const handleRiderLogin = (riderData, token) => {
    setRiderToken(token);
    setRiderUser(riderData);
    localStorage.setItem("rider_token", token);
    localStorage.setItem("rider_user", JSON.stringify(riderData));
  };

  const handleRiderLogout = () => {
    setRiderUser(null);
    setRiderToken(null);
    localStorage.removeItem("rider_token");
    localStorage.removeItem("rider_user");
  };

  const toggleLanguage = () => {
    setLanguage(prev => prev === "en" ? "pt" : "en");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const ProtectedRoute = ({ children, allowedRole }) => {
    if (!user) return <Navigate to="/auth" />;
    if (allowedRole && user.role !== allowedRole) return <Navigate to="/" />;
    return children;
  };

  const AdminProtectedRoute = ({ children }) => {
    if (!adminUser) return <Navigate to="/admin" />;
    return children;
  };

  const AdvertiserProtectedRoute = ({ children }) => {
    if (!advertiserUser) return <Navigate to="/ads" />;
    return children;
  };

  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          {/* Regular marketplace auth */}
          <Route path="/auth" element={
            user ? <Navigate to="/" /> : <AuthPage onLogin={handleLogin} language={language} toggleLanguage={toggleLanguage} />
          } />
          
          {/* Advertiser portal */}
          <Route path="/ads" element={
            advertiserUser ? <Navigate to="/ads/dashboard" /> : <AdvertiserAuthPage onLoginSuccess={handleAdvertiserLogin} />
          } />
          
          <Route path="/ads/dashboard" element={
            <AdvertiserProtectedRoute>
              <AdvertiserDashboard user={advertiserUser} token={advertiserToken} onLogout={handleAdvertiserLogout} />
            </AdvertiserProtectedRoute>
          } />
          
          {/* Ad Preview Page */}
          <Route path="/ads/preview" element={<AdPreviewPage />} />
          
          {/* Rider portal */}
          <Route path="/rider" element={
            riderUser ? <Navigate to="/rider/dashboard" /> : <RiderAuthPage onLoginSuccess={handleRiderLogin} />
          } />
          
          <Route path="/rider/dashboard" element={
            riderUser && riderToken ? <RiderDashboard rider={riderUser} token={riderToken} onLogout={handleRiderLogout} language={language} toggleLanguage={toggleLanguage} /> : <Navigate to="/rider" />
          } />

          {/* Car Marketplace - Public Access */}
          <Route path="/carros" element={
            <CarMarketplace user={user} token={token} />
          } />
          
          {/* Secure admin panel at /admin */}
          <Route path="/admin" element={
            adminUser ? <Navigate to="/admin/dashboard" /> : <AdminLoginPage onLoginSuccess={handleAdminLogin} />
          } />
          
          <Route path="/admin/dashboard" element={
            <AdminProtectedRoute>
              <NewAdminDashboard user={adminUser} token={adminToken} onLogout={handleAdminLogout} />
            </AdminProtectedRoute>
          } />
          
          <Route path="/store/*" element={
            <ProtectedRoute allowedRole="store_owner">
              <StoreOwnerDashboard user={user} onLogout={handleLogout} language={language} toggleLanguage={toggleLanguage} token={token} />
            </ProtectedRoute>
          } />

          {/* Redirect legacy/alias route */}
          <Route path="/store-owner" element={<Navigate to="/store" />} />

          {/* Legal Pages - Public Access */}
          <Route path="/privacy" element={<PrivacyPolicy />} />
          <Route path="/terms" element={<TermsOfService />} />
          
          {/* 404 Page */}
          <Route path="*" element={<NotFoundPage />} />
          
          <Route path="/" element={
            user?.role === "buyer" ? (
              <BuyerMarketplace user={user} onLogout={handleLogout} language={language} toggleLanguage={toggleLanguage} token={token} />
            ) : user?.role === "admin" ? (
              <Navigate to="/admin" />
            ) : user?.role === "store_owner" ? (
              <Navigate to="/store" />
            ) : (
              <Navigate to="/auth" />
            )
          } />
        </Routes>
      </BrowserRouter>
      <Toaster />
    </div>
  );
}

export default App;