import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../providers/AuthProvider';
import { usePayments } from '../../hooks/usePayments';

interface BalanceManagerProps {
  className?: string;
  showGameControls?: boolean;
  onStartGame?: (betAmount: number) => void;
  onCashOut?: () => void;
}

const BalanceManager: React.FC<BalanceManagerProps> = ({
  className = '',
  showGameControls = true,
  onStartGame,
  onCashOut,
}) => {
  const { user, loading: authLoading, refreshBalance, lockBalance, unlockBalance } = useAuth();
  const {
    paymentMethods,
    loadingMethods,
    currentTransaction,
    loading: paymentLoading,
    error: paymentError,
    fetchPaymentMethods,
    createDeposit,
    createWithdraw,
    checkTransactionStatus,
    formatCurrency,
    calculateNetAmount,
  } = usePayments();

  // Estados locales
  const [activeTab, setActiveTab] = useState<'deposit' | 'withdraw'>('deposit');
  const [selectedMethod, setSelectedMethod] = useState('');
  const [amount, setAmount] = useState('');
  const [withdrawAddress, setWithdrawAddress] = useState('');
  const [betAmount, setBetAmount] = useState('1');
  const [successMessage, setSuccessMessage] = useState('');
  const [showTransactionModal, setShowTransactionModal] = useState(false);

  // Cargar métodos de pago al montar
  useEffect(() => {
    if (user) {
      fetchPaymentMethods();
    }
  }, [user, fetchPaymentMethods]);

  // Auto-seleccionar primer método disponible
  useEffect(() => {
    if (paymentMethods.length > 0 && !selectedMethod) {
      setSelectedMethod(paymentMethods[0].id);
    }
  }, [paymentMethods, selectedMethod]);

  // Polling para transacciones activas
  useEffect(() => {
    if (currentTransaction && ['pending', 'waiting', 'confirming'].includes(currentTransaction.status)) {
      const interval = setInterval(() => {
        checkTransactionStatus(currentTransaction.id).catch(console.error);
      }, 10000); // Check every 10 seconds

      return () => clearInterval(interval);
    }
  }, [currentTransaction, checkTransactionStatus]);

  // Obtener método seleccionado
  const getSelectedMethod = () => {
    return paymentMethods.find(method => method.id === selectedMethod);
  };

  // Manejar depósito
  const handleDeposit = useCallback(async () => {
    const depositAmount = parseFloat(amount);
    const method = getSelectedMethod();
    
    if (!method) {
      alert('Por favor selecciona un método de pago');
      return;
    }
    
    if (!depositAmount || depositAmount <= 0) {
      alert('Por favor ingresa un monto válido');
      return;
    }
    
    if (depositAmount < method.minAmount) {
      alert(`Monto mínimo: ${formatCurrency(method.minAmount, method.symbol)}`);
      return;
    }
    
    if (depositAmount > method.maxAmount) {
      alert(`Monto máximo: ${formatCurrency(method.maxAmount, method.symbol)}`);
      return;
    }

    try {
      const transaction = await createDeposit({
        amount: depositAmount,
        currency: method.symbol,
        paymentMethod: method.id,
      });

      setSuccessMessage('¡Depósito iniciado! Sigue las instrucciones de pago.');
      setAmount('');
      setShowTransactionModal(true);
      
      // Auto-hide success message
      setTimeout(() => setSuccessMessage(''), 5000);
    } catch (error: any) {
      alert(`Error en depósito: ${error.message}`);
    }
  }, [amount, selectedMethod, createDeposit, formatCurrency, getSelectedMethod]);

  // Manejar retiro
  const handleWithdraw = useCallback(async () => {
    const withdrawAmount = parseFloat(amount);
    const method = getSelectedMethod();
    
    if (!method) {
      alert('Por favor selecciona un método de pago');
      return;
    }
    
    if (!withdrawAmount || withdrawAmount <= 0) {
      alert('Por favor ingresa un monto válido');
      return;
    }
    
    if (!withdrawAddress.trim()) {
      alert('Por favor ingresa una dirección válida');
      return;
    }
    
    if (!user || withdrawAmount > user.balance) {
      alert('Saldo insuficiente');
      return;
    }

    if (user.lockedBalance > 0) {
      alert('No puedes retirar mientras tengas balance bloqueado en juego');
      return;
    }

    const netAmount = calculateNetAmount(withdrawAmount, method.networkFee);
    if (netAmount <= 0) {
      alert(`El monto después de fees sería ${formatCurrency(netAmount, method.symbol)}`);
      return;
    }

    try {
      await createWithdraw({
        amount: withdrawAmount,
        currency: method.symbol,
        address: withdrawAddress,
        paymentMethod: method.id,
      });

      setSuccessMessage('¡Retiro solicitado! Se procesará en breve.');
      setAmount('');
      setWithdrawAddress('');
      setShowTransactionModal(true);
      
      // Auto-hide success message
      setTimeout(() => setSuccessMessage(''), 5000);
    } catch (error: any) {
      alert(`Error en retiro: ${error.message}`);
    }
  }, [amount, withdrawAddress, selectedMethod, user, createWithdraw, calculateNetAmount, formatCurrency, getSelectedMethod]);

  // Iniciar partida
  const handleStartGame = useCallback(() => {
    const gameAmount = parseFloat(betAmount);
    
    if (!gameAmount || gameAmount < 1 || gameAmount > 5) {
      alert('La apuesta debe ser entre 1 y 5 USD');
      return;
    }

    if (!user || user.balance < gameAmount) {
      alert('Saldo insuficiente para esta apuesta');
      return;
    }

    if (user.lockedBalance > 0) {
      alert('Ya tienes una partida en curso');
      return;
    }

    // Bloquear balance
    lockBalance(gameAmount);
    onStartGame?.(gameAmount);
  }, [betAmount, user, lockBalance, onStartGame]);

  // Cash out del juego
  const handleCashOut = useCallback(() => {
    if (!user || user.lockedBalance === 0) {
      alert('No tienes balance bloqueado en juego');
      return;
    }

    // Aplicar fee del 10% en cash out
    const cashOutAmount = user.lockedBalance * 0.9;
    
    // Desbloquear balance con el 90%
    unlockBalance(cashOutAmount);
    
    onCashOut?.();
  }, [user, unlockBalance, onCashOut]);

  if (authLoading) {
    return (
      <div className={`bg-gray-800 rounded-lg p-6 ${className}`}>
        <div className="text-center text-gray-400">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mx-auto mb-2"></div>
          <p>Cargando...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className={`bg-gray-800 rounded-lg p-6 ${className}`}>
        <div className="text-center text-gray-400">
          <p>Inicia sesión para gestionar tu balance</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-gray-800 rounded-lg p-6 space-y-6 ${className}`}>
      {/* Header con usuario */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-white">Balance Manager</h2>
          <p className="text-sm text-gray-400">Hola, {user.name}</p>
        </div>
        <button
          onClick={refreshBalance}
          disabled={authLoading}
          className="px-3 py-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white rounded text-sm transition-colors"
        >
          {authLoading ? '⟳' : '↻'} Refresh
        </button>
      </div>

      {/* Mensajes de error y éxito */}
      {paymentError && (
        <div className="bg-red-900/50 border border-red-500 text-red-200 px-4 py-2 rounded">
          {paymentError}
        </div>
      )}
      
      {successMessage && (
        <div className="bg-green-900/50 border border-green-500 text-green-200 px-4 py-2 rounded">
          {successMessage}
        </div>
      )}

      {/* Display de balances */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gray-700 rounded p-4">
          <div className="text-sm text-gray-400">Balance Disponible</div>
          <div className="text-xl font-bold text-green-400">
            ${user.balance.toFixed(2)} USD
          </div>
        </div>
        
        <div className="bg-gray-700 rounded p-4">
          <div className="text-sm text-gray-400">En Juego</div>
          <div className="text-xl font-bold text-yellow-400">
            ${user.lockedBalance.toFixed(2)} USD
          </div>
        </div>
        
        <div className="bg-gray-700 rounded p-4">
          <div className="text-sm text-gray-400">Total Depositado</div>
          <div className="text-lg font-semibold text-blue-400">
            ${user.totalDeposited.toFixed(2)} USD
          </div>
        </div>
        
        <div className="bg-gray-700 rounded p-4">
          <div className="text-sm text-gray-400">Partidas Jugadas</div>
          <div className="text-lg font-semibold text-purple-400">
            {user.gamesPlayed}
          </div>
        </div>
      </div>

      {/* Estado del juego */}
      {user.lockedBalance > 0 && (
        <div className="bg-yellow-900/30 border border-yellow-500 rounded p-4">
          <div className="flex justify-between items-center">
            <div>
              <div className="text-yellow-300 font-semibold">🎮 En Partida</div>
              <div className="text-sm text-gray-300">
                Apostado: ${user.lockedBalance.toFixed(2)} USD
              </div>
              <div className="text-sm text-gray-300">
                Cash Out: ${(user.lockedBalance * 0.9).toFixed(2)} USD (90%)
              </div>
            </div>
            {showGameControls && (
              <button
                onClick={handleCashOut}
                className="px-4 py-2 bg-yellow-600 hover:bg-yellow-700 text-white rounded font-semibold transition-colors"
              >
                Cash Out
              </button>
            )}
          </div>
        </div>
      )}

      {/* Transacción activa */}
      {currentTransaction && ['pending', 'waiting', 'confirming'].includes(currentTransaction.status) && (
        <div className="bg-blue-900/30 border border-blue-500 rounded p-4">
          <div className="flex justify-between items-center">
            <div>
              <div className="text-blue-300 font-semibold">
                💳 {currentTransaction.type === 'deposit' ? 'Depósito' : 'Retiro'} en Proceso
              </div>
              <div className="text-sm text-gray-300">
                Monto: {formatCurrency(currentTransaction.amount, currentTransaction.currency)}
              </div>
              <div className="text-sm text-gray-300">
                Estado: {currentTransaction.status}
              </div>
            </div>
            <button
              onClick={() => setShowTransactionModal(true)}
              className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm transition-colors"
            >
              Ver Detalles
            </button>
          </div>
        </div>
      )}

      {/* Tabs para Depósito/Retiro */}
      <div className="space-y-4">
        <div className="flex border-b border-gray-600">
          <button
            onClick={() => setActiveTab('deposit')}
            className={`px-4 py-2 font-semibold transition-colors ${
              activeTab === 'deposit'
                ? 'text-green-400 border-b-2 border-green-400'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            Depósito
          </button>
          <button
            onClick={() => setActiveTab('withdraw')}
            className={`px-4 py-2 font-semibold transition-colors ${
              activeTab === 'withdraw'
                ? 'text-blue-400 border-b-2 border-blue-400'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            Retiro
          </button>
        </div>

        {/* Selector de método de pago */}
        {!loadingMethods && paymentMethods.length > 0 && (
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Método de Pago
            </label>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-2">
              {paymentMethods.map((method) => (
                <button
                  key={method.id}
                  onClick={() => setSelectedMethod(method.id)}
                  className={`p-3 border rounded transition-colors ${
                    selectedMethod === method.id
                      ? 'border-blue-500 bg-blue-900/30 text-blue-300'
                      : 'border-gray-600 bg-gray-700 text-gray-300 hover:border-gray-500'
                  }`}
                >
                  <div className="font-semibold">{method.icon} {method.symbol}</div>
                  <div className="text-xs text-gray-400">{method.name}</div>
                  {method.network && (
                    <div className="text-xs text-gray-500">{method.network}</div>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Formulario de Depósito */}
        {activeTab === 'deposit' && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Cantidad a Depositar
              </label>
              <div className="flex space-x-2">
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  min="0"
                  step="0.01"
                  className="flex-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white placeholder-gray-400 focus:outline-none focus:border-green-500"
                />
                <div className="px-3 py-2 bg-gray-600 text-white rounded text-sm">
                  {getSelectedMethod()?.symbol || 'USD'}
                </div>
              </div>
              {getSelectedMethod() && (
                <div className="text-xs text-gray-400 mt-1">
                  Mín: {formatCurrency(getSelectedMethod()!.minAmount, getSelectedMethod()!.symbol)} | 
                  Máx: {formatCurrency(getSelectedMethod()!.maxAmount, getSelectedMethod()!.symbol)} | 
                  Fee: {formatCurrency(getSelectedMethod()!.networkFee, getSelectedMethod()!.symbol)}
                </div>
              )}
            </div>
            
            <button
              onClick={handleDeposit}
              disabled={paymentLoading || !amount || parseFloat(amount) <= 0 || !selectedMethod}
              className="w-full px-4 py-3 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-semibold rounded transition-colors"
            >
              {paymentLoading ? 'Procesando...' : 'Depositar'}
            </button>
          </div>
        )}

        {/* Formulario de Retiro */}
        {activeTab === 'withdraw' && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Cantidad a Retirar
              </label>
              <div className="flex space-x-2">
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  min="0"
                  step="0.01"
                  max={user.balance}
                  disabled={user.lockedBalance > 0}
                  className="flex-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 disabled:bg-gray-800 disabled:cursor-not-allowed"
                />
                <button
                  onClick={() => setAmount(user.balance.toString())}
                  disabled={user.lockedBalance > 0}
                  className="px-3 py-2 bg-gray-600 hover:bg-gray-500 disabled:bg-gray-700 disabled:cursor-not-allowed text-white rounded text-sm transition-colors"
                >
                  Max
                </button>
              </div>
              <div className="text-xs text-gray-400 mt-1">
                Disponible: ${user.balance.toFixed(2)} USD
                {user.lockedBalance > 0 && ' (Bloqueado - en partida)'}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Dirección de {getSelectedMethod()?.name || 'Criptomoneda'}
              </label>
              <input
                type="text"
                value={withdrawAddress}
                onChange={(e) => setWithdrawAddress(e.target.value)}
                placeholder={`Ingresa tu dirección ${getSelectedMethod()?.symbol || ''}`}
                disabled={user.lockedBalance > 0}
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 disabled:bg-gray-800 disabled:cursor-not-allowed"
              />
              {getSelectedMethod() && parseFloat(amount) > 0 && (
                <div className="text-xs text-gray-400 mt-1">
                  Recibirás: {formatCurrency(
                    calculateNetAmount(parseFloat(amount) || 0, getSelectedMethod()!.networkFee),
                    getSelectedMethod()!.symbol
                  )} (después de fees)
                </div>
              )}
            </div>
            
            <button
              onClick={handleWithdraw}
              disabled={
                paymentLoading || 
                !amount || 
                parseFloat(amount) <= 0 || 
                !withdrawAddress.trim() || 
                user.lockedBalance > 0 ||
                !selectedMethod
              }
              className="w-full px-4 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-semibold rounded transition-colors"
            >
              {paymentLoading ? 'Procesando...' : 'Retirar'}
            </button>
          </div>
        )}
      </div>

      {/* Controles del Juego */}
      {showGameControls && user.lockedBalance === 0 && (
        <div className="border-t border-gray-600 pt-4 space-y-4">
          <h3 className="text-lg font-semibold text-white">Iniciar Partida</h3>
          
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Apuesta (1-5 USD)
            </label>
            <div className="flex space-x-2">
              <input
                type="number"
                value={betAmount}
                onChange={(e) => setBetAmount(e.target.value)}
                min="1"
                max="5"
                step="0.1"
                className="flex-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white focus:outline-none focus:border-purple-500"
              />
              <div className="flex space-x-1">
                {[1, 2, 5].map((amount) => (
                  <button
                    key={amount}
                    onClick={() => setBetAmount(amount.toString())}
                    className="px-3 py-2 bg-gray-600 hover:bg-gray-500 text-white rounded text-sm transition-colors"
                  >
                    ${amount}
                  </button>
                ))}
              </div>
            </div>
          </div>
          
          <button
            onClick={handleStartGame}
            disabled={
              user.balance < parseFloat(betAmount) || 
              parseFloat(betAmount) < 1 || 
              parseFloat(betAmount) > 5
            }
            className="w-full px-4 py-3 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-bold rounded transition-colors"
          >
            🎮 Iniciar Partida (${betAmount} USD)
          </button>
        </div>
      )}

      {/* Modal de transacción */}
      {showTransactionModal && currentTransaction && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-white mb-4">
              Detalles de {currentTransaction.type === 'deposit' ? 'Depósito' : 'Retiro'}
            </h3>
            
            <div className="space-y-3">
              <div>
                <span className="text-gray-400">Monto:</span>
                <span className="text-white ml-2">
                  {formatCurrency(currentTransaction.amount, currentTransaction.currency)}
                </span>
              </div>
              
              <div>
                <span className="text-gray-400">Estado:</span>
                <span className={`ml-2 px-2 py-1 rounded text-xs ${
                  currentTransaction.status === 'completed' ? 'bg-green-600 text-white' :
                  currentTransaction.status === 'pending' ? 'bg-yellow-600 text-white' :
                  'bg-blue-600 text-white'
                }`}>
                  {currentTransaction.status}
                </span>
              </div>
              
              {currentTransaction.address && (
                <div>
                  <span className="text-gray-400">Dirección:</span>
                  <span className="text-white ml-2 text-sm break-all">
                    {currentTransaction.address}
                  </span>
                </div>
              )}
              
              {currentTransaction.paymentUrl && (
                <div>
                  <a
                    href={currentTransaction.paymentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded transition-colors"
                  >
                    Pagar Ahora
                  </a>
                </div>
              )}
            </div>
            
            <div className="flex space-x-3 mt-6">
              <button
                onClick={() => setShowTransactionModal(false)}
                className="flex-1 px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded transition-colors"
              >
                Cerrar
              </button>
              <button
                onClick={() => checkTransactionStatus(currentTransaction.id)}
                disabled={paymentLoading}
                className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white rounded transition-colors"
              >
                Actualizar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BalanceManager;