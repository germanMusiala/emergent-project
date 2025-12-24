import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';

function TermsOfService() {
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
        <h1 className="text-4xl font-bold text-gray-900 mb-8">Termos de Serviço</h1>
        
        <div className="space-y-6 text-gray-700">
          <section>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">1. Aceitação dos Termos</h2>
            <p>Ao usar o BANKADA, você concorda com estes termos de serviço.</p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">2. Uso da Plataforma</h2>
            <p>Você concorda em usar a plataforma apenas para fins legítimos e de acordo com todas as leis aplicáveis.</p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">3. Listagens de Veículos</h2>
            <p>Você é responsável pela precisão das informações nos anúncios de veículos.</p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">4. Pagamentos e Taxas</h2>
            <p>Todas as taxas de listagem e transação devem ser pagas conforme especificado.</p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">5. Modificações</h2>
            <p>Reservamo-nos o direito de modificar estes termos a qualquer momento.</p>
          </section>
        </div>
      </main>
    </div>
  );
}

export default TermsOfService;