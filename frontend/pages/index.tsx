import React, { useState } from 'react';
import { useAuth } from '../providers/AuthProvider';
import GameInterface from '../components/GameInterface';

const HomePage: React.FC = () => {
  const { user, loading, signInWithGoogle, signOut } = useAuth();
  const [currentView, setCurrentView] = useState<'home' | 'game' | 'balance'>('home');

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
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="bg-gray-800 rounded-lg p-6 mb-6">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-4">
              <h1 className="text-3xl font-bold text-white">
                🎮 Solana Agar
              </h1>
              
              {user && (
                <nav className="flex space-x-2">
                  <button
                    onClick={() => setCurrentView('home')}
                    className={`px-4 py-2 rounded transition-colors ${
                      currentView === 'home' 
                        ? 'bg-purple-600 text-white' 
                        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    }`}
                  >
                    🏠 Inicio
                  </button>
                  <button
                    onClick={() => setCurrentView('game')}
                    className={`px-4 py-2 rounded transition-colors ${
                      currentView === 'game' 
                        ? 'bg-purple-600 text-white' 
                        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    }`}
                  >
                    🎮 Jugar
                  </button>
                  <button
                    onClick={() => setCurrentView('balance')}
                    className={`px-4 py-2 rounded transition-colors ${
                      currentView === 'balance' 
                        ? 'bg-purple-600 text-white' 
                        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    }`}
                  >
                    💰 Balance
                  </button>
                </nav>
              )}
            </div>
            
            {user ? (
              <div className="flex items-center space-x-4">
                <img
                  src={user.picture}
                  alt={user.name}
                  className="w-10 h-10 rounded-full border-2 border-gray-600"
                />
                <div>
                  <div className="text-white font-medium">{user.name}</div>
                  <div className="text-green-400 text-sm">${user.balance.toFixed(2)} USD</div>
                </div>
                <button
                  onClick={signOut}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded transition-colors"
                >
                  Salir
                </button>
              </div>
            ) : (
              <button
                onClick={signInWithGoogle}
                className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition-colors"
              >
                Iniciar Sesión (Simulado)
              </button>
            )}
          </div>
        </div>

        {/* Content */}
        {!user ? (
          /* Landing Page */
          <div className="space-y-8">
            <div className="bg-gray-800 rounded-lg p-8 text-center">
              <h2 className="text-4xl font-bold text-white mb-4">
                Juega Agar.io con Dinero Real
              </h2>
              <p className="text-xl text-gray-300 mb-8">
                Conecta, deposita y compite por premios reales en el clásico juego multijugador
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className="bg-gray-700 rounded-lg p-6">
                  <div className="text-4xl mb-3">🔐</div>
                  <h3 className="text-lg font-semibold text-white mb-2">Login Seguro</h3>
                  <p className="text-gray-300 text-sm">
                    Inicia sesión con Google OAuth. Sin complicaciones, máxima seguridad.
                  </p>
                </div>
                
                <div className="bg-gray-700 rounded-lg p-6">
                  <div className="text-4xl mb-3">💳</div>
                  <h3 className="text-lg font-semibold text-white mb-2">Multi Crypto</h3>
                  <p className="text-gray-300 text-sm">
                    Deposita con BTC, ETH, USDT, LTC y más. Powered by NowPayments.
                  </p>
                </div>
                
                <div className="bg-gray-700 rounded-lg p-6">
                  <div className="text-4xl mb-3">⚡</div>
                  <h3 className="text-lg font-semibold text-white mb-2">Cash Out Instant</h3>
                  <p className="text-gray-300 text-sm">
                    Retira tus ganancias al instante. 90% para ti, 10% fee del sistema.
                  </p>
                </div>
              </div>

              <button
                onClick={signInWithGoogle}
                className="px-8 py-4 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white text-lg font-bold rounded-lg transition-all transform hover:scale-105"
              >
                🚀 Empezar a Jugar Ahora
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-gray-800 rounded-lg p-6">
                <h3 className="text-xl font-semibold text-white mb-4">🎮 Cómo Funciona</h3>
                <div className="space-y-3">
                  <div className="flex items-start space-x-3">
                    <span className="bg-purple-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold">1</span>
                    <div>
                      <h4 className="text-white font-medium">Deposita</h4>
                      <p className="text-gray-400 text-sm">Usa criptomonedas para cargar tu balance</p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3">
                    <span className="bg-purple-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold">2</span>
                    <div>
                      <h4 className="text-white font-medium">Juega</h4>
                      <p className="text-gray-400 text-sm">Apuesta $1-5 USD por partida</p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3">
                    <span className="bg-purple-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold">3</span>
                    <div>
                      <h4 className="text-white font-medium">Gana</h4>
                      <p className="text-gray-400 text-sm">Haz cash out cuando quieras</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-gray-800 rounded-lg p-6">
                <h3 className="text-xl font-semibold text-white mb-4">📈 Estadísticas</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-700 rounded p-3 text-center">
                    <div className="text-2xl font-bold text-green-400">$1.2K</div>
                    <div className="text-sm text-gray-400">Pagado Hoy</div>
                  </div>
                  <div className="bg-gray-700 rounded p-3 text-center">
                    <div className="text-2xl font-bold text-blue-400">247</div>
                    <div className="text-sm text-gray-400">Partidas Activas</div>
                  </div>
                  <div className="bg-gray-700 rounded p-3 text-center">
                    <div className="text-2xl font-bold text-purple-400">1.8K</div>
                    <div className="text-sm text-gray-400">Jugadores</div>
                  </div>
                  <div className="bg-gray-700 rounded p-3 text-center">
                    <div className="text-2xl font-bold text-yellow-400">99.1%</div>
                    <div className="text-sm text-gray-400">Uptime</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* User Dashboard */
          <div>
            {currentView === 'home' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* User Info */}
                <div className="bg-gray-800 rounded-lg p-6">
                  <h2 className="text-xl font-semibold text-white mb-4">Mi Perfil</h2>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-400">Email:</span>
                      <span className="text-white">{user.email}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Balance:</span>
                      <span className="text-green-400 font-semibold">${user.balance.toFixed(2)} USD</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">En Juego:</span>
                      <span className="text-yellow-400 font-semibold">${user.lockedBalance.toFixed(2)} USD</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Partidas:</span>
                      <span className="text-blue-400 font-semibold">{user.gamesPlayed}</span>
                    </div>
                  </div>
                  
                  <div className="mt-6 pt-4 border-t border-gray-600">
                    <button
                      onClick={() => setCurrentView('game')}
                      className="w-full px-4 py-3 bg-purple-600 hover:bg-purple-700 text-white font-semibold rounded-lg transition-colors"
                    >
                      🎮 Jugar Ahora
                    </button>
                  </div>
                </div>

                {/* Game Status */}
                <div className="bg-gray-800 rounded-lg p-6">
                  <h2 className="text-xl font-semibold text-white mb-4">Estado del Juego</h2>
                  
                  {user.lockedBalance > 0 ? (
                    <div className="text-center">
                      <div className="text-yellow-400 text-lg font-semibold mb-2">
                        🎮 Partida en Curso
                      </div>
                      <div className="text-gray-300 mb-4">
                        Apostado: ${user.lockedBalance.toFixed(2)} USD
                      </div>
                      <button 
                        onClick={() => setCurrentView('game')}
                        className="px-6 py-3 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg font-semibold transition-colors"
                      >
                        Continuar Partida
                      </button>
                    </div>
                  ) : (
                    <div className="text-center">
                      <div className="text-green-400 text-lg font-semibold mb-2">
                        ✅ Listo para Jugar
                      </div>
                      <div className="text-gray-300 mb-4">
                        Tu balance está disponible para nuevas partidas
                      </div>
                      <button 
                        onClick={() => setCurrentView('game')}
                        className="px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold transition-colors"
                      >
                        Nueva Partida
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {currentView === 'game' && <GameInterface />}

            {currentView === 'balance' && (
              <div className="bg-gray-800 rounded-lg p-6">
                <h2 className="text-xl font-semibold text-white mb-4">💰 Gestión de Balance</h2>
                <p className="text-gray-400 mb-4">
                  Aquí irá el BalanceManager component que creamos anteriormente.
                </p>
                <div className="bg-blue-900/20 border border-blue-500 rounded p-4">
                  <p className="text-blue-300 text-sm">
                    🚧 Próximamente: Integración con NowPayments para depósitos y retiros con criptomonedas.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Development Notice */}
        <div className="bg-blue-900/20 border border-blue-500 rounded-lg p-4 mt-6">
          <h3 className="text-blue-300 font-semibold mb-2">🚧 Modo Desarrollo</h3>
          <p className="text-gray-300 text-sm">
            GameCanvas totalmente funcional con IA, colisiones, y cash out. 
            Usuario simulado para testing. Para producción: integrar Google OAuth real, NowPayments, y backend con WebSocket.
          </p>
        </div>
      </div>
    </div>
  );
};

export default HomePage;