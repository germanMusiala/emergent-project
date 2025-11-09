import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import axios from "axios";
import { API } from "@/App";

const AdvertiserAuthPage = ({ onLoginSuccess }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  
  // Login form
  const [loginForm, setLoginForm] = useState({
    email: "",
    password: ""
  });
  
  // Register form
  const [registerForm, setRegisterForm] = useState({
    email: "",
    company_name: "",
    nif: "",
    phone: "",
    password: ""
  });

  const validateNIF = (nif) => {
    // Angolan NIF: 9 digits
    return /^\d{9}$/.test(nif);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await axios.post(`${API}/advertiser/login`, loginForm);
      
      localStorage.setItem("advertiser_token", response.data.token);
      localStorage.setItem("advertiser_user", JSON.stringify(response.data.advertiser));
      
      toast.success("Login bem-sucedido!");
      onLoginSuccess(response.data.advertiser, response.data.token);
    } catch (error) {
      toast.error(error.response?.data?.detail || "Erro ao fazer login");
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    
    // Validate NIF
    if (!validateNIF(registerForm.nif)) {
      toast.error("NIF inválido. Deve conter 9 dígitos");
      return;
    }

    setLoading(true);

    try {
      const response = await axios.post(`${API}/advertiser/register`, registerForm);
      
      localStorage.setItem("advertiser_token", response.data.token);
      localStorage.setItem("advertiser_user", JSON.stringify(response.data.advertiser));
      
      toast.success("Conta criada com sucesso!");
      onLoginSuccess(response.data.advertiser, response.data.token);
    } catch (error) {
      toast.error(error.response?.data?.detail || "Erro ao criar conta");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-slate-900 flex items-center justify-center p-4">
      <Card className="w-full max-w-md p-8 shadow-2xl">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-blue-600 rounded-full mb-4">
            <span className="text-4xl">📢</span>
          </div>
          <div className="bankada-logo-container mb-4">
            <img 
              src="https://customer-assets.emergentagent.com/job_motorspare-market/artifacts/4kzj2l9t_Bankada_logo.jpg" 
              alt="BANKADA Logo" 
              className="bankada-logo-image"
            />
            <p className="bankada-tagline">Mercado Digital de Peças Auto</p>
          </div>
          <h2 className="text-2xl font-bold text-slate-800 mb-2">Portal de Anunciantes</h2>
        </div>

        {/* Toggle Tabs */}
        <div className="flex gap-2 mb-6">
          <Button
            onClick={() => setIsLogin(true)}
            className={`flex-1 ${isLogin ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'}`}
          >
            Login
          </Button>
          <Button
            onClick={() => setIsLogin(false)}
            className={`flex-1 ${!isLogin ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'}`}
          >
            Registar
          </Button>
        </div>

        {/* Login Form */}
        {isLogin ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <Label>Email</Label>
              <Input
                type="email"
                value={loginForm.email}
                onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                placeholder="seu@email.com"
                required
                className="mt-2"
              />
            </div>

            <div>
              <Label>Palavra-passe</Label>
              <Input
                type="password"
                value={loginForm.password}
                onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                placeholder="••••••••"
                required
                className="mt-2"
              />
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-lg"
            >
              {loading ? "A entrar..." : "Entrar"}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <Label>Nome da Empresa</Label>
              <Input
                value={registerForm.company_name}
                onChange={(e) => setRegisterForm({ ...registerForm, company_name: e.target.value })}
                placeholder="Sua Empresa Lda"
                required
                className="mt-2"
              />
            </div>

            <div>
              <Label>Email</Label>
              <Input
                type="email"
                value={registerForm.email}
                onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
                placeholder="empresa@email.com"
                required
                className="mt-2"
              />
            </div>

            <div>
              <Label>NIF (9 dígitos)</Label>
              <Input
                value={registerForm.nif}
                onChange={(e) => setRegisterForm({ ...registerForm, nif: e.target.value.replace(/\D/g, '').slice(0, 9) })}
                placeholder="123456789"
                maxLength={9}
                required
                className="mt-2"
              />
              {registerForm.nif && !validateNIF(registerForm.nif) && (
                <p className="text-red-600 text-sm mt-1">NIF deve ter 9 dígitos</p>
              )}
            </div>

            <div>
              <Label>Telefone</Label>
              <Input
                type="tel"
                value={registerForm.phone}
                onChange={(e) => setRegisterForm({ ...registerForm, phone: e.target.value })}
                placeholder="244 XXX XXX XXX"
                required
                className="mt-2"
              />
            </div>

            <div>
              <Label>Palavra-passe</Label>
              <Input
                type="password"
                value={registerForm.password}
                onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })}
                placeholder="••••••••"
                required
                minLength={6}
                className="mt-2"
              />
            </div>

            <Button
              type="submit"
              disabled={loading || (registerForm.nif && !validateNIF(registerForm.nif))}
              className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-lg"
            >
              {loading ? "A criar conta..." : "Criar Conta"}
            </Button>
          </form>
        )}

        <div className="mt-6 pt-6 border-t">
          <p className="text-sm text-slate-600 text-center">
            Anuncie o seu negócio nas 7 zonas estratégicas do BANKADA
          </p>
        </div>
      </Card>
    </div>
  );
};

export default AdvertiserAuthPage;
