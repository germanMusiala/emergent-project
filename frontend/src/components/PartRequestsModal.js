import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import axios from "axios";
import { API } from "@/App";

const PartRequestsModal = ({ open, onClose, token, userRole }) => {
  const [requests, setRequests] = useState([]);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [responses, setResponses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showResponseForm, setShowResponseForm] = useState(false);
  
  const [responseForm, setResponseForm] = useState({
    offered_price: "",
    description: "",
    availability: "immediate"
  });

  useEffect(() => {
    if (open) {
      fetchRequests();
    }
  }, [open]);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/part-requests`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRequests(res.data);
    } catch (error) {
      toast.error("Erro ao carregar pedidos");
    } finally {
      setLoading(false);
    }
  };

  const fetchRequestDetail = async (requestId) => {
    try {
      const res = await axios.get(`${API}/part-requests/${requestId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSelectedRequest(res.data.request);
      setResponses(res.data.responses);
      if (userRole === "store_owner") {
        setShowResponseForm(true);
      }
    } catch (error) {
      toast.error("Erro ao carregar detalhes");
    }
  };

  const submitResponse = async () => {
    if (!responseForm.offered_price || !responseForm.description) {
      toast.error("Preencha todos os campos");
      return;
    }

    setLoading(true);
    try {
      await axios.post(
        `${API}/part-requests/${selectedRequest.id}/respond?offered_price=${responseForm.offered_price}&description=${encodeURIComponent(responseForm.description)}&availability=${responseForm.availability}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success("Resposta enviada com sucesso!");
      setResponseForm({ offered_price: "", description: "", availability: "immediate" });
      setShowResponseForm(false);
      setSelectedRequest(null);
      fetchRequests();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Erro ao enviar resposta");
    } finally {
      setLoading(false);
    }
  };

  const acceptResponse = async (responseId) => {
    if (!window.confirm("Tem certeza que deseja aceitar esta oferta?")) return;

    setLoading(true);
    try {
      const res = await axios.post(
        `${API}/part-requests/${selectedRequest.id}/accept/${responseId}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success("Oferta aceite! Contacto do vendedor: " + res.data.seller_contact.phone);
      setSelectedRequest(null);
      fetchRequests();
    } catch (error) {
      toast.error("Erro ao aceitar oferta");
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const colors = {
      open: "bg-green-100 text-green-700",
      responded: "bg-blue-100 text-blue-700",
      closed: "bg-slate-100 text-slate-700"
    };
    const labels = {
      open: "Aberto",
      responded: "Com Respostas",
      closed: "Fechado"
    };
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${colors[status]}`}>
        {labels[status]}
      </span>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {userRole === "store_owner" ? "Pedidos de Peças - Responder" : "Meus Pedidos de Peças"}
          </DialogTitle>
        </DialogHeader>

        {!selectedRequest ? (
          <div className="space-y-4">
            {loading ? (
              <p className="text-center py-8 text-slate-500">A carregar...</p>
            ) : requests.length === 0 ? (
              <Card className="p-8 text-center">
                <p className="text-slate-500">
                  {userRole === "store_owner" 
                    ? "Nenhum pedido disponível no momento" 
                    : "Você não tem pedidos ativos"}
                </p>
              </Card>
            ) : (
              <div className="grid gap-3">
                {requests.map((request) => (
                  <Card
                    key={request.id}
                    className="p-4 hover:shadow-md transition-shadow cursor-pointer"
                    onClick={() => fetchRequestDetail(request.id)}
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="font-bold text-lg">{request.part_name}</h3>
                          {getStatusBadge(request.status)}
                        </div>
                        <div className="text-sm text-slate-600 space-y-1">
                          <p><strong>Veículo:</strong> {request.car_brand} {request.car_model}</p>
                          <p><strong>Qualidade:</strong> {request.quality}</p>
                          {userRole === "store_owner" && (
                            <p><strong>Comprador:</strong> {request.buyer_name}</p>
                          )}
                          <p className="text-xs text-slate-500">
                            {new Date(request.created_at).toLocaleDateString('pt-PT')}
                          </p>
                        </div>
                      </div>
                      <Button size="sm" variant="outline">Ver Detalhes →</Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            <Button variant="outline" onClick={() => setSelectedRequest(null)}>
              ← Voltar
            </Button>

            <Card className="p-6 bg-blue-50">
              <h3 className="text-xl font-bold mb-4">{selectedRequest.part_name}</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <strong>Veículo:</strong> {selectedRequest.car_brand} {selectedRequest.car_model}
                </div>
                <div>
                  <strong>Qualidade:</strong> {selectedRequest.quality}
                </div>
                <div>
                  <strong>Status:</strong> {getStatusBadge(selectedRequest.status)}
                </div>
                <div>
                  <strong>Data:</strong> {new Date(selectedRequest.created_at).toLocaleDateString('pt-PT')}
                </div>
                {userRole === "buyer" && (
                  <>
                    <div>
                      <strong>Comprador:</strong> {selectedRequest.buyer_name}
                    </div>
                    <div>
                      <strong>Contacto:</strong> {selectedRequest.buyer_phone}
                    </div>
                  </>
                )}
              </div>
              {selectedRequest.description && (
                <div className="mt-4">
                  <strong>Descrição:</strong>
                  <p className="text-sm mt-1">{selectedRequest.description}</p>
                </div>
              )}
            </Card>

            {/* Responses Section */}
            <div>
              <h4 className="font-bold text-lg mb-3">
                Respostas ({responses.length})
              </h4>
              {responses.length === 0 ? (
                <p className="text-slate-500 text-sm">Nenhuma resposta ainda</p>
              ) : (
                <div className="space-y-3">
                  {responses.map((response) => (
                    <Card key={response.id} className={`p-4 ${response.status === 'accepted' ? 'border-green-500 border-2' : ''}`}>
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <p className="font-semibold">{response.seller_name}</p>
                          <p className="text-sm text-slate-600 mt-1">{response.description}</p>
                          <div className="flex gap-4 mt-2 text-sm">
                            <div>
                              <strong className="text-green-600">{response.offered_price} Kzs</strong>
                            </div>
                            <div className="text-slate-600">
                              Disponibilidade: {response.availability}
                            </div>
                          </div>
                          {response.status === 'accepted' && (
                            <p className="text-green-600 font-semibold mt-2">✓ Aceite</p>
                          )}
                        </div>
                        {userRole === "buyer" && response.status === "pending" && selectedRequest.status !== "closed" && (
                          <Button
                            onClick={() => acceptResponse(response.id)}
                            disabled={loading}
                            className="bg-green-600 hover:bg-green-700"
                            size="sm"
                          >
                            Aceitar Oferta
                          </Button>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>

            {/* Response Form for Sellers */}
            {userRole === "store_owner" && showResponseForm && selectedRequest.status === "open" && (
              <Card className="p-6 bg-slate-50">
                <h4 className="font-bold mb-4">Enviar Proposta</h4>
                <div className="space-y-4">
                  <div>
                    <Label>Preço Oferecido (Kzs)</Label>
                    <Input
                      type="number"
                      value={responseForm.offered_price}
                      onChange={(e) => setResponseForm({ ...responseForm, offered_price: e.target.value })}
                      placeholder="5000"
                    />
                  </div>
                  <div>
                    <Label>Descrição / Condição da Peça</Label>
                    <Input
                      value={responseForm.description}
                      onChange={(e) => setResponseForm({ ...responseForm, description: e.target.value })}
                      placeholder="Nova, original, com garantia..."
                    />
                  </div>
                  <div>
                    <Label>Disponibilidade</Label>
                    <select
                      className="w-full border rounded p-2"
                      value={responseForm.availability}
                      onChange={(e) => setResponseForm({ ...responseForm, availability: e.target.value })}
                    >
                      <option value="immediate">Imediato</option>
                      <option value="1-3_days">1-3 dias</option>
                      <option value="1_week">1 semana</option>
                      <option value="custom">Sob consulta</option>
                    </select>
                  </div>
                  <Button
                    onClick={submitResponse}
                    disabled={loading}
                    className="w-full bg-blue-600 hover:bg-blue-700"
                  >
                    {loading ? "A enviar..." : "Enviar Proposta"}
                  </Button>
                </div>
              </Card>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default PartRequestsModal;
