import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';

function PrivacyPolicy() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-900">BANKADA</h1>
          <Button onClick={() => navigate('/')} variant="outline">Voltar</Button>
        </div>
      </header>
      <main className="max-w-4xl mx-auto px-4 py-12">
        <h1 className="text-4xl font-bold text-gray-900 mb-8">Política de Privacidade</h1>
        
        <div className="space-y-6 text-gray-700">
          <section>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">1. Informações que Coletamos</h2>
            <p>Coletamos informações pessoais como nome, telefone, email e endereço quando você cria uma conta ou lista um veículo.</p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">2. Como Usamos Suas Informações</h2>
            <p>Usamos suas informações para processar transações, melhorar nossos serviços e comunicar sobre sua conta.</p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">3. Compartilhamento de Dados</h2>
            <p>Não vendemos suas informações pessoais. Compartilhamos apenas quando necessário para completar transações.</p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">4. Segurança</h2>
            <p>Implementamos medidas de segurança para proteger suas informações pessoais.</p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">5. Contato</h2>
            <p>Para questões sobre privacidade, entre em contato: privacy@bankada.ao</p>
          </section>
        </div>
      </main>
    </div>
  );
}

export default PrivacyPolicy;