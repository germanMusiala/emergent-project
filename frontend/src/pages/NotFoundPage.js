import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';

function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="text-center">
        <h1 className="text-9xl font-bold text-gray-300">404</h1>
        <h2 className="text-3xl font-bold text-gray-800 mt-4">Página Não Encontrada</h2>
        <p className="text-gray-600 mt-2 mb-8">A página que procura não existe ou foi movida.</p>
        <div className="flex gap-3 justify-center">
          <Button onClick={() => navigate('/')} className="bg-blue-600 hover:bg-blue-700 text-white">
            Voltar à Página Inicial
          </Button>
          <Button onClick={() => navigate('/carros')} variant="outline">
            Ver Carros à Venda
          </Button>
        </div>
      </div>
    </div>
  );
}

export default NotFoundPage;