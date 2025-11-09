import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { toast } from "react-hot-toast";
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import useWebSocket from "../hooks/useWebSocket";
import { translations } from "../App";

// Fix default marker icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const API = process.env.REACT_APP_BACKEND_URL || "http://localhost:8001";

function RiderDashboard({ rider, token, onLogout, language = "pt", toggleLanguage }) {
  const t = translations[language];
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [riderLocation, setRiderLocation] = useState(null);
  const [locationPermission, setLocationPermission] = useState(false);
  const navigate = useNavigate();
  
  // WebSocket connection
  const { connected, lastMessage, updateLocation } = useWebSocket(
    rider?.id,
    "rider",
    token
  );

  useEffect(() => {
    if (!rider || !token) {
      navigate("/rider");
      return;
    }
    
    // Request geolocation permission on load
    requestLocation();
    fetchOrders();
  }, [rider, token]);
  
  // Handle WebSocket messages
  useEffect(() => {
    if (lastMessage) {
      if (lastMessage.type === 'order_assigned' || lastMessage.type === 'new_order') {
        toast.success('Nova entrega disponível!');
        fetchOrders(); // Refresh orders
      } else if (lastMessage.type === 'status_change') {
        fetchOrders(); // Refresh on any status change
      }
    }
  }, [lastMessage]);
  
  // Update location every 30 seconds
  useEffect(() => {
    if (locationPermission && riderLocation) {
      const interval = setInterval(() => {
        requestLocation();
      }, 30000); // 30 seconds
      
      return () => clearInterval(interval);
    }
  }, [locationPermission, riderLocation]);
  
  const requestLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const location = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          };
          setRiderLocation(location);
          setLocationPermission(true);
          
          // Update location in backend via WebSocket
          updateLocation(location.latitude, location.longitude);
          
          // Also update via REST API
          try {
            await axios.post(
              `${API}/api/rider/update-location?latitude=${location.latitude}&longitude=${location.longitude}`,
              {},
              { headers: { Authorization: `Bearer ${token}` } }
            );
          } catch (error) {
            console.error('Error updating location:', error);
          }
        },
        (error) => {
          console.error('Geolocation error:', error);
          toast.error('Permissão de localização negada. Ative para aceitar entregas.');
          setLocationPermission(false);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        }
      );
    }
  };


  const fetchOrders = async () => {
    try {
      const response = await axios.get(`${API}/api/rider/orders`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setOrders(response.data);
    } catch (error) {
      toast.error("Erro ao carregar pedidos");
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async (orderId) => {
    try {
      await axios.post(
        `${API}/api/rider/orders/${orderId}/accept`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success("Entrega aceite!");
      fetchOrders();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Erro ao aceitar entrega");
    }
  };

  const handleDeliver = async (orderId) => {
    try {
      await axios.post(
        `${API}/api/rider/orders/${orderId}/deliver`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success("Pedido marcado como entregue!");
      fetchOrders();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Erro ao marcar como entregue");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("rider_token");
    localStorage.removeItem("rider_user");
    onLogout();
    navigate("/rider");
  };

  const myOrders = orders.filter(o => o.is_assigned_to_me);
  const availableOrders = orders.filter(o => !o.is_assigned_to_me);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-green-600 text-white p-4 shadow-lg">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div>
            <div className="bankada-logo-container">
              <img 
                src="https://customer-assets.emergentagent.com/job_motorspare-market/artifacts/4kzj2l9t_Bankada_logo.jpg" 
                alt="BANKADA" 
                className="bankada-logo-image-compact"
                style={{filter: 'drop-shadow(0 4px 8px rgba(255,255,255,0.3))'}}
              />
              <p className="bankada-tagline-compact text-green-50">Mercado Digital de Peças Auto</p>
            </div>
            <div>
              <h2 className="text-lg font-bold">🛵 {t.riderDashboard}</h2>
              <p className="text-green-100 text-sm">{language === "pt" ? "Olá" : "Hello"}, {rider?.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            {/* Location Status */}
            <div className="flex items-center gap-2 bg-white/20 px-3 py-2 rounded-lg">
              <div className={`w-3 h-3 rounded-full ${locationPermission ? 'bg-green-300 animate-pulse' : 'bg-red-300'}`}></div>
              <span className="text-sm">
                {locationPermission ? `📍 ${t.gpsActive}` : `📍 ${t.gpsInactive}`}
              </span>
            </div>
            
            {/* WebSocket Status */}
            <div className="flex items-center gap-2 bg-white/20 px-3 py-2 rounded-lg">
              <div className={`w-3 h-3 rounded-full ${connected ? 'bg-green-300 animate-pulse' : 'bg-yellow-300'}`}></div>
              <span className="text-sm">
                {connected ? `🔗 ${t.connected}` : `🔗 ${t.reconnecting}`}
              </span>
            </div>
            
            {/* Language Toggle */}
            <Button 
              onClick={toggleLanguage}
              variant="outline"
              className="bg-white/20 hover:bg-white/30 text-white border-white/30"
            >
              {language === "en" ? "🇵🇹 PT" : "🇬🇧 EN"}
            </Button>
            
            <Button 
              onClick={handleLogout}
              className="bg-white text-green-600 hover:bg-green-50"
            >
              {t.logout}
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 md:p-8">
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
          </div>
        ) : (
          <div className="space-y-8">
            {/* My Deliveries */}
            <section>
              <h2 className="text-2xl font-bold text-slate-800 mb-4">
                📦 Minhas Entregas ({myOrders.length})
              </h2>
              
              {myOrders.length === 0 ? (
                <Card className="p-8 text-center">
                  <p className="text-slate-500">Ainda não tem entregas atribuídas</p>
                </Card>
              ) : (
                <div className="grid gap-4">
                  {myOrders.map((order) => (
                    <Card key={order.id} className="p-6 border-l-4 border-green-600">
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h3 className="text-lg font-bold text-slate-800">
                            Pedido #{order.id.slice(0, 8)}
                          </h3>
                          <p className="text-sm text-slate-600">
                            Cliente: {order.buyer_name}
                          </p>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          order.delivery_status === "assigned" 
                            ? "bg-blue-100 text-blue-700"
                            : order.delivery_status === "delivered"
                            ? "bg-green-100 text-green-700"
                            : "bg-yellow-100 text-yellow-700"
                        }`}>
                          {order.delivery_status === "assigned" 
                            ? "Atribuído"
                            : order.delivery_status === "delivered"
                            ? "Entregue"
                            : order.delivery_status}
                        </span>
                      </div>

                      <div className="space-y-2 mb-4">
                        <div className="flex items-start gap-2">
                          <span className="text-slate-600">🏪 Loja (Recolha):</span>
                          <p className="font-semibold text-slate-800">
                            {order.store_location || "Avenida 4 de Fevereiro, Luanda"}
                          </p>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="text-slate-600">📍 Cliente (Entrega):</span>
                          <p className="font-semibold text-slate-800">
                            {order.delivery_address || "Não especificada"}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-slate-600">📦 Itens:</span>
                          <p className="font-semibold text-slate-800">
                            {order.items?.length || 0} peças
                          </p>
                        </div>
                        {order.items && order.items.length > 0 && (
                          <div className="mt-3 p-3 bg-slate-50 rounded-lg">
                            <p className="text-sm font-semibold text-slate-700 mb-2">Detalhes das Peças:</p>
                            <ul className="text-sm text-slate-600 space-y-1">
                              {order.items.map((item, idx) => (
                                <li key={idx}>
                                  • {item.title || item.part_name || 'Peça'} (x{item.quantity || 1})
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        
                        {/* View on Map Button */}
                        <Button
                          onClick={() => setSelectedOrder(order)}
                          variant="outline"
                          size="sm"
                          className="w-full mt-2"
                        >
                          🗺️ Ver no Mapa
                        </Button>
                      </div>

                      {order.delivery_status === "assigned" && (
                        <Button
                          onClick={() => handleDeliver(order.id)}
                          className="w-full bg-green-600 hover:bg-green-700"
                        >
                          ✓ Marcar como Entregue
                        </Button>
                      )}

                      {order.delivery_status === "delivered" && (
                        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                          <p className="text-sm text-yellow-800">
                            ⏳ Aguardando confirmação do comprador
                          </p>
                        </div>
                      )}
                    </Card>
                  ))}
                </div>
              )}
            </section>

            {/* Available Deliveries */}
            <section>
              <h2 className="text-2xl font-bold text-slate-800 mb-4">
                🎯 Entregas Disponíveis ({availableOrders.length})
              </h2>
              
              {availableOrders.length === 0 ? (
                <Card className="p-8 text-center">
                  <p className="text-slate-500">Não há entregas disponíveis no momento</p>
                </Card>
              ) : (
                <div className="grid gap-4">
                  {availableOrders.map((order) => (
                    <Card key={order.id} className="p-6 hover:shadow-lg transition-shadow">
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h3 className="text-lg font-bold text-slate-800">
                            Pedido #{order.id.slice(0, 8)}
                          </h3>
                          <p className="text-sm text-slate-600">
                            Cliente: {order.buyer_name}
                          </p>
                        </div>
                        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-700">
                          Novo
                        </span>
                      </div>

                      <div className="space-y-2 mb-4">
                        <div className="flex items-start gap-2">
                          <span className="text-slate-600">🏪 Loja (Recolha):</span>
                          <p className="font-semibold text-slate-800">
                            {order.store_location || "Avenida 4 de Fevereiro, Luanda"}
                          </p>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="text-slate-600">📍 Cliente (Entrega):</span>
                          <p className="font-semibold text-slate-800">
                            {order.delivery_address || "Não especificada"}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-slate-600">📦 Itens:</span>
                          <p className="font-semibold text-slate-800">
                            {order.items?.length || 0} peças
                          </p>
                        </div>
                        {order.items && order.items.length > 0 && (
                          <div className="mt-3 p-3 bg-slate-50 rounded-lg">
                            <p className="text-sm font-semibold text-slate-700 mb-2">Detalhes das Peças:</p>
                            <ul className="text-sm text-slate-600 space-y-1">
                              {order.items.map((item, idx) => (
                                <li key={idx}>
                                  • {item.title || item.part_name || 'Peça'} (x{item.quantity || 1})
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        
                        {/* View on Map Button */}
                        <Button
                          onClick={() => setSelectedOrder(order)}
                          variant="outline"
                          size="sm"
                          className="w-full mt-2"
                        >
                          🗺️ Ver no Mapa
                        </Button>
                      </div>

                      <Button
                        onClick={() => handleAccept(order.id)}
                        className="w-full bg-blue-600 hover:bg-blue-700"
                      >
                        Aceitar Entrega
                      </Button>
                    </Card>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
      
      {/* Map Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setSelectedOrder(null)}>
          <div className="bg-white rounded-lg w-full max-w-4xl max-h-[90vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
            <div className="p-4 border-b flex justify-between items-center">
              <h3 className="text-xl font-bold">🗺️ Rota de Entrega #{selectedOrder.id.slice(0, 8)}</h3>
              <button onClick={() => setSelectedOrder(null)} className="text-2xl">&times;</button>
            </div>
            <div className="p-4">
              <div className="mb-4 grid grid-cols-2 gap-4">
                <div className="p-3 bg-green-50 rounded-lg">
                  <p className="text-sm font-semibold text-green-800 mb-1">🏪 Loja (Pickup)</p>
                  <p className="text-sm text-green-700">{selectedOrder.store_location || "Avenida 4 de Fevereiro, Luanda"}</p>
                </div>
                <div className="p-3 bg-blue-50 rounded-lg">
                  <p className="text-sm font-semibold text-blue-800 mb-1">📍 Cliente (Delivery)</p>
                  <p className="text-sm text-blue-700">{selectedOrder.delivery_address}</p>
                </div>
              </div>
              
              {riderLocation && locationPermission ? (
                <div style={{ height: '500px', width: '100%' }}>
                  <MapContainer
                    center={[riderLocation.latitude, riderLocation.longitude]}
                    zoom={13}
                    style={{ height: '100%', width: '100%' }}
                  >
                    <TileLayer
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    />
                    
                    {/* Rider Location */}
                    <Marker position={[riderLocation.latitude, riderLocation.longitude]}>
                      <Popup>
                        <strong>Sua Localização</strong><br />
                        Estafeta: {rider?.name}
                      </Popup>
                    </Marker>
                    
                    {/* Store Location */}
                    {selectedOrder.store_latitude && selectedOrder.store_longitude && (
                      <>
                        <Marker position={[selectedOrder.store_latitude, selectedOrder.store_longitude]}>
                          <Popup>
                            <strong>🏪 Loja (Pickup)</strong><br />
                            {selectedOrder.store_location}
                          </Popup>
                        </Marker>
                        {/* Line from rider to store */}
                        <Polyline
                          positions={[
                            [riderLocation.latitude, riderLocation.longitude],
                            [selectedOrder.store_latitude, selectedOrder.store_longitude]
                          ]}
                          color="green"
                          weight={3}
                          dashArray="10, 10"
                        />
                      </>
                    )}
                  </MapContainer>
                </div>
              ) : (
                <div className="h-64 bg-slate-100 rounded-lg flex flex-col items-center justify-center">
                  <p className="text-slate-600 mb-4">📍 Ative a localização para ver o mapa</p>
                  <Button onClick={requestLocation} className="bg-blue-600">
                    Ativar Localização
                  </Button>
                </div>
              )}
              
              <div className="mt-4 p-4 bg-slate-50 rounded-lg">
                <h4 className="font-bold mb-2">Itens para Entregar:</h4>
                {selectedOrder.items && selectedOrder.items.length > 0 ? (
                  <ul className="space-y-1">
                    {selectedOrder.items.map((item, idx) => (
                      <li key={idx} className="text-sm">
                        • {item.title || item.part_name || 'Peça'} (x{item.quantity || 1})
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-slate-600">{selectedOrder.items?.length || 0} peças</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default RiderDashboard;
