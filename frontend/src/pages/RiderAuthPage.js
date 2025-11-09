import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { toast } from "react-hot-toast";

const API = process.env.REACT_APP_BACKEND_URL || "http://localhost:8001";

function RiderAuthPage({ onLoginSuccess }) {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const [loginData, setLoginData] = useState({
    email: "",
    password: ""
  });

  const [registerData, setRegisterData] = useState({
    name: "",
    phone: "",
    email: "",
    password: ""
  });

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await axios.post(`${API}/api/rider/login`, loginData);
      
      localStorage.setItem("rider_token", response.data.token);
      localStorage.setItem("rider_user", JSON.stringify(response.data.rider));
      
      toast.success("Login bem-sucedido!");
      onLoginSuccess(response.data.rider, response.data.token);
      navigate("/rider/dashboard");
    } catch (error) {
      toast.error(error.response?.data?.detail || "Erro ao fazer login");
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await axios.post(`${API}/api/rider/register`, registerData);
      
      localStorage.setItem("rider_token", response.data.token);
      localStorage.setItem("rider_user", JSON.stringify(response.data.rider));
      
      toast.success("Registo concluído com sucesso!");
      onLoginSuccess(response.data.rider, response.data.token);
      navigate("/rider/dashboard");
    } catch (error) {
      toast.error(error.response?.data?.detail || "Erro ao registar");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-600 to-green-800 flex items-center justify-center p-4">
      <Card className="w-full max-w-md p-8">
        <div className="text-center mb-8">
          <div className="bankada-logo-container mb-4">
            <img 
              src="https://customer-assets.emergentagent.com/job_motorspare-market/artifacts/4kzj2l9t_Bankada_logo.jpg" 
              alt="BANKADA Logo" 
              className="bankada-logo-image"
            />
            <p className="bankada-tagline">Mercado Digital de Peças Auto</p>
          </div>
          <h2 className="text-2xl font-bold text-green-800">🛵 Portal do Entregador</h2>
        </div>

        {isLogin ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <h2 className="text-2xl font-bold text-slate-800 mb-4">Entrar</h2>
            
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Email</label>
              <Input
                type="email"
                value={loginData.email}
                onChange={(e) => setLoginData({ ...loginData, email: e.target.value })}
                required
                placeholder="seu@email.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Palavra-passe</label>
              <Input
                type="password"
                value={loginData.password}
                onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                required
                placeholder="••••••••"
              />
            </div>

            <Button 
              type="submit" 
              disabled={loading}
              className="w-full h-12 bg-green-600 hover:bg-green-700 text-lg"
            >
              {loading ? "A entrar..." : "Entrar"}
            </Button>

            <p className="text-center text-sm text-slate-600 mt-4">
              Ainda não tem conta?{" "}
              <button
                type="button"
                onClick={() => setIsLogin(false)}
                className="text-green-600 hover:text-green-700 font-semibold"
              >
                Registar
              </button>
            </p>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-4">
            <h2 className="text-2xl font-bold text-slate-800 mb-4">Registar</h2>
            
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Nome Completo</label>
              <Input
                type="text"
                value={registerData.name}
                onChange={(e) => setRegisterData({ ...registerData, name: e.target.value })}
                required
                placeholder="João Silva"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Telefone</label>
              <Input
                type="tel"
                value={registerData.phone}
                onChange={(e) => setRegisterData({ ...registerData, phone: e.target.value })}
                required
                placeholder="+244 900 000 000"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Email</label>
              <Input
                type="email"
                value={registerData.email}
                onChange={(e) => setRegisterData({ ...registerData, email: e.target.value })}
                required
                placeholder="seu@email.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Palavra-passe</label>
              <Input
                type="password"
                value={registerData.password}
                onChange={(e) => setRegisterData({ ...registerData, password: e.target.value })}
                required
                placeholder="••••••••"
              />
            </div>

            <Button 
              type="submit" 
              disabled={loading}
              className="w-full h-12 bg-green-600 hover:bg-green-700 text-lg"
            >
              {loading ? "A registar..." : "Criar Conta"}
            </Button>

            <p className="text-center text-sm text-slate-600 mt-4">
              Já tem conta?{" "}
              <button
                type="button"
                onClick={() => setIsLogin(true)}
                className="text-green-600 hover:text-green-700 font-semibold"
              >
                Entrar
              </button>
            </p>
          </form>
        )}
      </Card>
    </div>
  );
}

export default RiderAuthPage;
