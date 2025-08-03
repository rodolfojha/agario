import React, { useState } from 'react';
import { useAuth } from '../providers/AuthProvider';
import GameCanvas from './Game/GameCanvas';

interface GameResult {
  finalValue: number;
  initialBet: number;
  profit: number;
  gameTime: number;
  wasManualCashOut: boolean;
}

const GameInterface: React.FC = () => {
  const { user, lockBalance, unlockBalance } = useAuth();
  const [gameActive, setGameActive] = useState(false);
  const [selectedBet, setSelectedBet] = useState(1);
  const [gameResult, setGameResult] = useState<GameResult | null>(null);
  const [showResult, setShowResult] = useState(false);

  const handleStartGame = () => {
    if (!user || user.balance < selectedBet) {
      alert('Saldo insuficiente para esta apuesta');
      return;
    }

    setGameActive(true);
    setGameResult(null);
    setShowResult(false);
  };

  const handleGameEnd = (finalValue: number, wasManualCashOut: boolean) => {
    const profit = finalValue - selectedBet;
    const gameTime = Date.now(); // Simplificado para demo
    
    const result: GameResult = {
      finalValue,
      initialBet: selectedBet,
      profit,
      gameTime: 0, // Se calcularía desde el GameCanvas
      wasManualCashOut,
    };
    
    setGameResult(result);
    setShowResult(true);
    setGameActive(false);
    
    // Actualizar estadísticas del usuario (simplificado)
    // En producción esto se haría via API
    console.log('Juego terminado:', result);
  };

  const handleNewGame = () => {
    setShowResult(false);
    setGameResult(null);
  };

  if (!user) {
    return (
      <div className="bg-gray-800 rounded-lg p-8 text-center">
        <h2 className="text-xl text-white mb-4">Inicia sesión para jugar</h2>
        <p className="text-gray-400">Conecta tu cuenta para empezar a jugar Agar.io</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header del juego */}
      <div className="bg-gray-800 rounded-lg p-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-white">🎮 Agar.io Game</h1>
            <p className="text-gray-400">Juega y gana dinero real</p>
          </div>
          <div className="text-right">
            <div className="text-sm text-gray-400">Tu Balance</div>
            <div className="text-xl font-bold text-green-400">
              ${user.balance.toFixed(2)} USD
            </div>
            {user.lockedBalance > 0 && (
              <div className="text-sm text-yellow-400">
                En juego: ${user.lockedBalance.toFixed(2)}
              </div>
            )}
          </div>
        </div>
      </div>

      {!gameActive && !showResult && (
        /* Pantalla de selección de apuesta */
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-gray-800 rounded-lg p-6">
            <h2 className="text-xl font-semibold text-white mb-4">Configurar Partida</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Selecciona tu apuesta (1-5 USD)
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {[1, 2, 3, 4, 5].map((bet) => (
                    <button
                      key={bet}
                      onClick={() => setSelectedBet(bet)}
                      disabled={user.balance < bet}
                      className={`p-3 rounded font-semibold transition-colors ${
                        selectedBet === bet
                          ? 'bg-purple-600 text-white'
                          : user.balance >= bet
                          ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                          : 'bg-gray-700 text-gray-500 cursor-not-allowed'
                      }`}
                    >
                      ${bet}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-gray-700 rounded p-4">
                <h3 className="font-semibold text-white mb-2">Detalles de la apuesta:</h3>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Apuesta:</span>
                    <span className="text-white">${selectedBet.toFixed(2)} USD</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Cash Out (90%):</span>
                    <span className="text-green-400">${(selectedBet * 0.9).toFixed(2)} USD</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Fee del sistema:</span>
                    <span className="text-red-400">${(selectedBet * 0.1).toFixed(2)} USD (10%)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Tiempo máximo:</span>
                    <span className="text-blue-400">5 minutos</span>
                  </div>
                </div>
              </div>

              <button
                onClick={handleStartGame}
                disabled={user.balance < selectedBet || user.lockedBalance > 0}
                className="w-full px-6 py-3 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-bold rounded-lg transition-colors"
              >
                {user.lockedBalance > 0 
                  ? 'Ya tienes una partida activa' 
                  : `🚀 Iniciar Partida (${selectedBet} USD)`
                }
              </button>
            </div>
          </div>

          <div className="bg-gray-800 rounded-lg p-6">
            <h2 className="text-xl font-semibold text-white mb-4">📊 Estadísticas</h2>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-gray-700 rounded p-3 text-center">
                <div className="text-2xl font-bold text-blue-400">
                  {user.gamesPlayed}
                </div>
                <div className="text-sm text-gray-400">Partidas Jugadas</div>
              </div>
              
              <div className="bg-gray-700 rounded p-3 text-center">
                <div className="text-2xl font-bold text-green-400">
                  ${user.totalDeposited.toFixed(0)}
                </div>
                <div className="text-sm text-gray-400">Total Depositado</div>
              </div>
              
              <div className="bg-gray-700 rounded p-3 text-center">
                <div className="text-2xl font-bold text-purple-400">
                  ${user.totalWithdrawn.toFixed(0)}
                </div>
                <div className="text-sm text-gray-400">Total Retirado</div>
              </div>
              
              <div className="bg-gray-700 rounded p-3 text-center">
                <div className="text-2xl font-bold text-yellow-400">
                  {user.isVerified ? '✅' : '⏳'}
                </div>
                <div className="text-sm text-gray-400">
                  {user.isVerified ? 'Verificado' : 'Pendiente'}
                </div>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              <h3 className="font-semibold text-white">🎯 Cómo Jugar:</h3>
              <ul className="space-y-1 text-sm text-gray-300">
                <li>• Controla tu círculo con el mouse</li>
                <li>• Come círculos más pequeños para crecer</li>
                <li>• Presiona ESPACIO para dividirte</li>
                <li>• Haz Cash Out cuando quieras (90% del valor)</li>
                <li>• Evita ser comido por círculos más grandes</li>
                <li>• Máximo 5 minutos por partida</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {gameActive && (
        /* Pantalla de juego */
        <div className="space-y-4">
          <div className="bg-gray-800 rounded-lg p-4">
            <div className="flex justify-between items-center">
              <div className="text-white">
                <span className="text-sm text-gray-400">Partida en curso • Apuesta: </span>
                <span className="font-semibold">${selectedBet.toFixed(2)} USD</span>
              </div>
              <div className="text-yellow-400 font-semibold">
                🎮 JUGANDO...
              </div>
            </div>
          </div>
          
          <GameCanvas
            initialBet={selectedBet}
            onGameEnd={handleGameEnd}
            className="mx-auto"
          />
        </div>
      )}

      {showResult && gameResult && (
        /* Pantalla de resultados */
        <div className="bg-gray-800 rounded-lg p-6">
          <div className="text-center space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-white mb-2">
                {gameResult.profit > 0 ? '🎉 ¡Felicitaciones!' : '😔 Fin del Juego'}
              </h2>
              <p className="text-gray-400">
                {gameResult.wasManualCashOut 
                  ? 'Hiciste cash out manual' 
                  : 'La partida ha terminado'
                }
              </p>
            </div>

            <div className="bg-gray-700 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-white mb-4">📊 Resumen de la Partida</h3>
              
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Apuesta inicial:</span>
                    <span className="text-white">${gameResult.initialBet.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Valor final:</span>
                    <span className="text-green-400 font-semibold">
                      ${gameResult.finalValue.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Ganancia/Pérdida:</span>
                    <span className={`font-semibold ${
                      gameResult.profit > 0 ? 'text-green-400' : 'text-red-400'
                    }`}>
                      {gameResult.profit > 0 ? '+' : ''}${gameResult.profit.toFixed(2)}
                    </span>
                  </div>
                </div>
                
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Tipo de salida:</span>
                    <span className="text-blue-400">
                      {gameResult.wasManualCashOut ? 'Cash Out' : 'Auto'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Fee aplicado:</span>
                    <span className="text-yellow-400">10%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Balance actual:</span>
                    <span className="text-green-400 font-semibold">
                      ${user.balance.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex space-x-4 justify-center">
              <button
                onClick={handleNewGame}
                className="px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white font-semibold rounded-lg transition-colors"
              >
                🎮 Nueva Partida
              </button>
              <button
                onClick={() => window.location.href = '/balance'}
                className="px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg transition-colors"
              >
                💰 Gestionar Balance
              </button>
            </div>

            {gameResult.profit > 0 && (
              <div className="bg-green-900/20 border border-green-500 rounded-lg p-4">
                <h4 className="text-green-400 font-semibold mb-2">🎯 ¡Buen juego!</h4>
                <p className="text-gray-300 text-sm">
                  Has ganado ${gameResult.profit.toFixed(2)} USD en esta partida. 
                  El dinero ya está disponible en tu balance.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tutorial flotante */}
      {!gameActive && !showResult && (
        <div className="bg-blue-900/20 border border-blue-500 rounded-lg p-4">
          <div className="flex items-start space-x-3">
            <div className="text-blue-400 text-xl">💡</div>
            <div>
              <h4 className="text-blue-300 font-semibold mb-1">Consejos para Jugar</h4>
              <ul className="text-gray-300 text-sm space-y-1">
                <li>• Empieza con apuestas pequeñas para practicar</li>
                <li>• El cash out manual es tu amigo - úsalo estratégicamente</li>
                <li>• Dividirte puede ayudarte a escapar o atacar</li>
                <li>• Los círculos más grandes se mueven más lento</li>
                <li>• Siempre ten un plan de escape</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GameInterface;