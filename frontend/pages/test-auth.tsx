import React, { useState, useEffect } from 'react';
import { useAuth } from '../providers/AuthProvider';
import GoogleAuthButton from '../components/GoogleAuthButton';
import UserProfile from '../components/UserProfile';
import BalanceManager from '../components/Balance/BalanceManager';

const TestAuthPage: React.FC = () => {
  const { user, loading } = useAuth();
  const [gameStatus, setGameStatus] = useState<'idle' | 'playing'>('idle');
  const [currentBet, setCurrentBet] = useState<number>(0);

  const handleStartGame = (betAmount: number) => {
    console.log(`🎮 Iniciando partida con apuesta: $${betAmount} USD`);
    setCurrentBet(betAmount);
    setGameStatus('playing');
    
    // Simular que la partida termina después de 30 segundos
    setTimeout(() => {
      console.log(`🎯 Partida terminada - Cash out automático`);
      setGameStatus('idle');
      setCurrentBet(0);
    }, 30000);
  };

  const handleCashOut = () => {
    console.log(`💰 Cash out manual - $${currentBet} USD`);
    setGameStatus('idle');
    setCurrentBet(0);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p className="text-white text-lg">Cargando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-gray-800 rounded-lg p-6">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold text-white">
              🧪 Test Auth + Payments System
            </h1>
            {user && (
              <UserProfile compact={true} showDropdown={true} />
            )}
          </div>
          
          {user && (
            <div className="mt-4 p-4 bg-green-900/20 border border-green-600 rounded">
              <p className="text-green-300">
                ✅ Sesión iniciada como {user.name} - Sistema listo para probar
              </p>
            </div>
          )}
        </div>

        {!user ? (
          /* Login Section */
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-gray-800 rounded-lg p-8">
              <h2 className="text-xl font-semibold text-white mb-6 text-center">
                Iniciar Sesión
              </h2>
              <GoogleAuthButton 
                mode="signin" 
                className="w-full"
              />
            </div>
            
            <div className="bg-gray-800 rounded-lg p-8">
              <h2 className="text-xl font-semibold text-white mb-6 text-center">
                Registrarse
              </h2>
              <GoogleAuthButton 
                mode="signup" 
                text="signup_with"
                className="w-full"
              />
            </div>
          </div>
        ) : (
          /* Dashboard Section */
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* User Info Sidebar */}
            <div className="space-y-4">
              <div className="bg-gray-800 rounded-lg p-6">
                <h2 className="text-lg font-semibold text-white mb-4">Mi Perfil</h2>
                <UserProfile showDropdown={false} />
              </div>
              
              <div className="bg-gray-800 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Estado Actual</h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Estado:</span>
                    <span className={`px-2 py-1 rounded text-xs ${
                      user.lockedBalance > 0 ? 'bg-yellow-600 text-white' : 'bg-green-600 text-white'
                    }`}>
                      {user.lockedBalance > 0 ? 'En Juego' : 'Disponible'}
                    </span>
                  </div>
                  
                  <div className="flex justify-between">
                    <span className="text-gray-400">Verificado:</span>
                    <span className={`px-2 py-1 rounded text-xs ${
                      user.isVerified ? 'bg-green-600 text-white' : 'bg-red-600 text-white'
                    }`}>
                      {user.isVerified ? 'Sí' : 'No'}
                    </span>
                  </div>
                  
                  <div className="flex justify-between">
                    <span className="text-gray-400">Miembro desde:</span>
                    <span className="text-white text-sm">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Balance Manager */}
            <div className="lg:col-span-2">
              <BalanceManager
                showGameControls={true}
                onStartGame={handleStartGame}
                onCashOut={handleCashOut}
                className="w-full"
              />
            </div>
          </div>
        )}

        {/* Game Status Simulation */}
        {user && gameStatus === 'playing' && (
          <div className="bg-purple-900/30 border border-purple-500 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-purple-300 mb-2">
              🎮 Simulación de Partida Activa
            </h3>
            <p className="text-gray-300">
              Apuesta actual: <span className="font-bold text-purple-400">${currentBet} USD</span>
            </p>
            <p className="text-sm text-gray-400 mt-2">
              La partida terminará automáticamente en 30 segundos o puedes hacer cash out manual.
            </p>
            <div className="mt-4 flex space-x-3">
              <button
                onClick={handleCashOut}
                className="px-4 py-2 bg-yellow-600 hover:bg-yellow-700 text-white rounded font-semibold transition-colors"
              >
                💰 Cash Out Manual (${(currentBet * 0.9).toFixed(2)} USD)
              </button>
              <div className="px-4 py-2 bg-gray-700 text-gray-300 rounded">
                Estado: Jugando...
              </div>
            </div>
          </div>
        )}

        {/* Development Instructions */}
        <div className="bg-blue-900/20 border border-blue-500 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-blue-300 mb-4">
            📋 Sistema Actualizado - Google Auth + NowPayments
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-semibold text-green-400 mb-2">✅ Cambios Implementados:</h4>
              <ul className="space-y-1 text-sm text-gray-300">
                <li>• Google OAuth para autenticación</li>
                <li>• Sistema de balance interno (USD)</li>
                <li>• Integración con NowPayments.io</li>
                <li>• Soporte multi-cripto (BTC, ETH, USDT, etc.)</li>
                <li>• UI actualizada para pagos crypto</li>
                <li>• Gestión de transacciones en tiempo real</li>
                <li>• Sistema de fees y cash out</li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold text-yellow-400 mb-2">🔄 Próximos Pasos:</h4>
              <ul className="space-y-1 text-sm text-gray-300">
                <li>• Configurar Google OAuth real</li>
                <li>• Integrar API de NowPayments</li>
                <li>• Crear backend con base de datos</li>
                <li>• Implementar WebSocket para juego</li>
                <li>• Agregar GameCanvas component</li>
                <li>• Sistema de notificaciones</li>
                <li>• Historial de transacciones</li>
              </ul>
            </div>
          </div>
          
          <div className="border-t border-gray-600 pt-4 mt-4">
            <h4 className="font-semibold text-purple-400 mb-2">🔧 Variables de Entorno Necesarias:</h4>
            <div className="bg-gray-800 rounded p-3 text-xs text-gray-300 font-mono">
              <div>NEXT_PUBLIC_GOOGLE_CLIENT_ID=tu_google_client_id</div>
              <div>NOWPAYMENTS_API_KEY=tu_nowpayments_api_key</div>
              <div>NOWPAYMENTS_SANDBOX=true # para testing</div>
              <div>DATABASE_URL=postgresql://...</div>
              <div>JWT_SECRET=tu_jwt_secret</div>
            </div>
          </div>
        </div>

        {/* Testing Instructions */}
        {user && (
          <div className="bg-gray-800 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-white mb-4">
              🧪 Cómo Probar el Sistema
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div className="bg-gray-700 rounded p-3">
                <h4 className="font-semibold text-green-400 mb-2">1. Pagos</h4>
                <ul className="text-gray-300 space-y-1">
                  <li>• Selecciona una criptomoneda</li>
                  <li>• Prueba depósitos simulados</li>
                  <li>• Verifica cálculos de fees</li>
                  <li>• Prueba retiros con validaciones</li>
                </ul>
              </div>
              
              <div className="bg-gray-700 rounded p-3">
                <h4 className="font-semibold text-blue-400 mb-2">2. Juego</h4>
                <ul className="text-gray-300 space-y-1">
                  <li>• Inicia partida con 1-5 USD</li>
                  <li>• Observa balance bloqueado</li>
                  <li>• Prueba cash out manual</li>
                  <li>• Verifica fee del 10%</li>
                </ul>
              </div>
              
              <div className="bg-gray-700 rounded p-3">
                <h4 className="font-semibold text-purple-400 mb-2">3. Usuario</h4>
                <ul className="text-gray-300 space-y-1">
                  <li>• Revisa perfil completo</li>
                  <li>• Prueba dropdown de usuario</li>
                  <li>• Verifica estadísticas</li>
                  <li>• Prueba cerrar sesión</li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TestAuthPage;