import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import axios from "axios";
import { API, translations } from "@/App";

const AuthPage = ({ onLogin, language, toggleLanguage }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    phone: "",
    password: "",
    name: "",
    role: "buyer"
  });
  const [loading, setLoading] = useState(false);
  const t = translations[language];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const endpoint = isLogin ? "/auth/login" : "/auth/register";
      const response = await axios.post(`${API}${endpoint}`, formData);
      
      toast.success(isLogin ? "Login successful!" : "Registration successful!");
      onLogin(response.data.token, response.data.user);
    } catch (error) {
      toast.error(error.response?.data?.detail || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100 p-4">
      <div className="absolute top-4 right-4">
        <Button
          onClick={toggleLanguage}
          variant="outline"
          className="bg-white/80 backdrop-blur-sm"
          data-testid="language-toggle-btn"
        >
          {language === "en" ? "🇵🇹 Português" : "🇬🇧 English"}
        </Button>
      </div>

      <Card className="w-full max-w-md p-8 shadow-2xl border-0 bg-white/90 backdrop-blur-sm">
        <div className="text-center mb-8">
          <div className="bankada-logo-container mb-6">
            <img 
              src="https://customer-assets.emergentagent.com/job_motorspare-market/artifacts/4kzj2l9t_Bankada_logo.jpg" 
              alt="BANKADA Logo" 
              className="bankada-logo-image"
            />
            <p className="bankada-tagline">Mercado Digital de Peças Auto</p>
          </div>
        </div>

        {/* Login Tabs */}
        <div className="flex mb-6 border-b border-slate-200">
          <button
            className={`flex-1 pb-3 text-sm font-medium transition-colors relative ${
              isLogin ? "text-blue-600" : "text-slate-500 hover:text-slate-700"
            }`}
            onClick={() => setIsLogin(true)}
          >
            {t.login}
            {isLogin && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 rounded-t-full" />
            )}
          </button>
          <button
            className={`flex-1 pb-3 text-sm font-medium transition-colors relative ${
              !isLogin ? "text-blue-600" : "text-slate-500 hover:text-slate-700"
            }`}
            onClick={() => setIsLogin(false)}
          >
            {t.register}
            {!isLogin && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 rounded-t-full" />
            )}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <Label htmlFor="phone" className="text-slate-700 font-medium">{t.phone}</Label>
            <Input
              id="phone"
              type="tel"
              placeholder="+244 XXX XXX XXX"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              required
              className="mt-1.5 h-11"
              data-testid="phone-input"
            />
          </div>

          {!isLogin && (
            <div>
              <Label htmlFor="name" className="text-slate-700 font-medium">{t.name}</Label>
              <Input
                id="name"
                type="text"
                placeholder={t.name}
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                className="mt-1.5 h-11"
                data-testid="name-input"
              />
            </div>
          )}

          <div>
            <Label htmlFor="password" className="text-slate-700 font-medium">{t.password}</Label>
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              required
              className="mt-1.5 h-11"
              data-testid="password-input"
            />
          </div>

          {!isLogin && (
            <div>
              <Label htmlFor="role" className="text-slate-700 font-medium">Role</Label>
              <select
                id="role"
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                className="w-full mt-1.5 h-11 px-3 border border-slate-300 rounded-md bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                data-testid="role-select"
              >
                <option value="buyer">{t.buyer}</option>
                <option value="store_owner">{t.storeOwner}</option>
                <option value="admin">{t.admin}</option>
              </select>
            </div>
          )}

          <Button
            type="submit"
            disabled={loading}
            className="w-full h-11 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-semibold shadow-lg"
            data-testid="auth-submit-btn"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              isLogin ? t.login : t.register
            )}
          </Button>
        </form>

        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={() => setIsLogin(!isLogin)}
            className="text-blue-600 hover:text-blue-700 font-medium text-sm"
            data-testid="toggle-auth-mode-btn"
          >
            {isLogin ? `${t.register}?` : `${t.login}?`}
          </button>
        </div>

        {/* Admin Access Link */}
        <div className="mt-6 pt-6 border-t border-slate-200">
          <a
            href="/admin"
            className="flex items-center justify-center gap-2 text-slate-500 hover:text-slate-700 text-xs transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
            Acesso Administrativo
          </a>
        </div>
      </Card>

      {/* Hero Image */}
      <div className="hidden lg:block absolute bottom-0 right-0 w-1/3 h-2/3 opacity-10">
        <img
          src="https://images.unsplash.com/photo-1537462715879-360eeb61a0ad?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1ODB8MHwxfHNlYXJjaHwxfHxjYXIlMjBwYXJ0c3xlbnwwfHx8fDE3NjA1MTg0NzJ8MA&ixlib=rb-4.1.0&q=85"
          alt="Car parts"
          className="w-full h-full object-cover"
        />
      </div>
    </div>
  );
};

export default AuthPage;