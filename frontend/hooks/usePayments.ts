import { useState, useCallback } from 'react';
import { useAuth } from '../providers/AuthProvider';

interface PaymentMethod {
  id: string;
  name: string;
  symbol: string;
  icon: string;
  minAmount: number;
  maxAmount: number;
  networkFee: number;
  processingTime: string;
  network?: string;
}

interface DepositRequest {
  amount: number;
  currency: string;
  paymentMethod: string;
}

interface WithdrawRequest {
  amount: number;
  currency: string;
  address: string;
  paymentMethod: string;
}

interface PaymentTransaction {
  id: string;
  type: 'deposit' | 'withdraw';
  amount: number;
  currency: string;
  status: 'pending' | 'waiting' | 'confirming' | 'confirmed' | 'completed' | 'failed' | 'cancelled';
  address?: string;
  paymentUrl?: string;
  networkFee: number;
  actuallyPaid?: number;
  createdAt: string;
  updatedAt: string;
  confirmations?: number;
  requiredConfirmations?: number;
  txHash?: string;
}

interface UsePaymentsReturn {
  // Available payment methods
  paymentMethods: PaymentMethod[];
  loadingMethods: boolean;
  
  // Transaction state
  currentTransaction: PaymentTransaction | null;
  transactions: PaymentTransaction[];
  loading: boolean;
  error: string | null;
  
  // Functions
  fetchPaymentMethods: () => Promise<void>;
  createDeposit: (request: DepositRequest) => Promise<PaymentTransaction>;
  createWithdraw: (request: WithdrawRequest) => Promise<PaymentTransaction>;
  checkTransactionStatus: (transactionId: string) => Promise<PaymentTransaction>;
  getTransactionHistory: () => Promise<void>;
  cancelTransaction: (transactionId: string) => Promise<void>;
  
  // Utilities
  formatCurrency: (amount: number, currency: string) => string;
  calculateNetAmount: (amount: number, fee: number) => number;
}

export const usePayments = (): UsePaymentsReturn => {
  const { user, refreshBalance } = useAuth();
  
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [loadingMethods, setLoadingMethods] = useState(false);
  const [currentTransaction, setCurrentTransaction] = useState<PaymentTransaction | null>(null);
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Obtener métodos de pago disponibles
  const fetchPaymentMethods = useCallback(async () => {
    setLoadingMethods(true);
    setError(null);

    try {
      const response = await fetch('/api/payments/methods', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('agar_token')}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch payment methods');
      }

      const methods = await response.json();
      setPaymentMethods(methods);
    } catch (err: any) {
      setError(err.message || 'Error fetching payment methods');
      
      // Fallback con métodos simulados para desarrollo
      setPaymentMethods([
        {
          id: 'btc',
          name: 'Bitcoin',
          symbol: 'BTC',
          icon: '₿',
          minAmount: 0.0001,
          maxAmount: 10,
          networkFee: 0.0005,
          processingTime: '10-60 min',
        },
        {
          id: 'eth',
          name: 'Ethereum',
          symbol: 'ETH',
          icon: 'Ξ',
          minAmount: 0.001,
          maxAmount: 100,
          networkFee: 0.005,
          processingTime: '5-30 min',
        },
        {
          id: 'usdt_trc20',
          name: 'Tether USDT',
          symbol: 'USDT',
          icon: '₮',
          minAmount: 1,
          maxAmount: 10000,
          networkFee: 1.5,
          processingTime: '5-15 min',
          network: 'TRC20',
        },
        {
          id: 'usdc_erc20',
          name: 'USD Coin',
          symbol: 'USDC',
          icon: 'USDC',
          minAmount: 1,
          maxAmount: 10000,
          networkFee: 2.5,
          processingTime: '10-30 min',
          network: 'ERC20',
        },
        {
          id: 'ltc',
          name: 'Litecoin',
          symbol: 'LTC',
          icon: 'Ł',
          minAmount: 0.01,
          maxAmount: 1000,
          networkFee: 0.001,
          processingTime: '15-45 min',
        },
      ]);
    } finally {
      setLoadingMethods(false);
    }
  }, []);

  // Crear depósito
  const createDeposit = useCallback(async (request: DepositRequest): Promise<PaymentTransaction> => {
    if (!user) {
      throw new Error('User not authenticated');
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/payments/deposit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('agar_token')}`,
        },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create deposit');
      }

      const transaction = await response.json();
      setCurrentTransaction(transaction);
      
      // Actualizar lista de transacciones
      setTransactions(prev => [transaction, ...prev]);
      
      return transaction;
    } catch (err: any) {
      setError(err.message || 'Error creating deposit');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [user]);

  // Crear retiro
  const createWithdraw = useCallback(async (request: WithdrawRequest): Promise<PaymentTransaction> => {
    if (!user) {
      throw new Error('User not authenticated');
    }

    if (user.balance < request.amount) {
      throw new Error('Insufficient balance');
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/payments/withdraw', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('agar_token')}`,
        },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create withdrawal');
      }

      const transaction = await response.json();
      setCurrentTransaction(transaction);
      
      // Actualizar balance optimísticamente
      refreshBalance();
      
      // Actualizar lista de transacciones
      setTransactions(prev => [transaction, ...prev]);
      
      return transaction;
    } catch (err: any) {
      setError(err.message || 'Error creating withdrawal');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [user, refreshBalance]);

  // Verificar estado de transacción
  const checkTransactionStatus = useCallback(async (transactionId: string): Promise<PaymentTransaction> => {
    try {
      const response = await fetch(`/api/payments/status/${transactionId}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('agar_token')}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to check transaction status');
      }

      const transaction = await response.json();
      
      // Actualizar transacción actual si es la misma
      if (currentTransaction?.id === transactionId) {
        setCurrentTransaction(transaction);
      }
      
      // Actualizar en la lista
      setTransactions(prev => 
        prev.map(tx => tx.id === transactionId ? transaction : tx)
      );
      
      // Si se completó un depósito, actualizar balance
      if (transaction.type === 'deposit' && transaction.status === 'completed') {
        refreshBalance();
      }
      
      return transaction;
    } catch (err: any) {
      setError(err.message || 'Error checking transaction status');
      throw err;
    }
  }, [currentTransaction, refreshBalance]);

  // Obtener historial de transacciones
  const getTransactionHistory = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/payments/history', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('agar_token')}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch transaction history');
      }

      const history = await response.json();
      setTransactions(history);
    } catch (err: any) {
      setError(err.message || 'Error fetching transaction history');
      
      // Datos simulados para desarrollo
      setTransactions([
        {
          id: 'tx_1',
          type: 'deposit',
          amount: 50,
          currency: 'USDT',
          status: 'completed',
          networkFee: 1.5,
          actuallyPaid: 51.5,
          createdAt: new Date(Date.now() - 86400000).toISOString(),
          updatedAt: new Date(Date.now() - 86400000 + 3600000).toISOString(),
          confirmations: 6,
          requiredConfirmations: 6,
          txHash: '0x1234...abcd',
        },
        {
          id: 'tx_2',
          type: 'withdraw',
          amount: 25,
          currency: 'BTC',
          status: 'pending',
          networkFee: 0.0005,
          address: 'bc1q...xyz',
          createdAt: new Date(Date.now() - 7200000).toISOString(),
          updatedAt: new Date(Date.now() - 7200000).toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Cancelar transacción
  const cancelTransaction = useCallback(async (transactionId: string) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/payments/cancel/${transactionId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('agar_token')}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to cancel transaction');
      }

      // Actualizar estado de transacción
      await checkTransactionStatus(transactionId);
    } catch (err: any) {
      setError(err.message || 'Error cancelling transaction');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [checkTransactionStatus]);

  // Formatear moneda
  const formatCurrency = useCallback((amount: number, currency: string): string => {
    const formatters: { [key: string]: { decimals: number; symbol: string } } = {
      BTC: { decimals: 8, symbol: '₿' },
      ETH: { decimals: 6, symbol: 'Ξ' },
      USDT: { decimals: 2, symbol: '₮' },
      USDC: { decimals: 2, symbol: 'USDC' },
      LTC: { decimals: 4, symbol: 'Ł' },
    };

    const formatter = formatters[currency] || { decimals: 2, symbol: currency };
    return `${formatter.symbol}${amount.toFixed(formatter.decimals)}`;
  }, []);

  // Calcular monto neto
  const calculateNetAmount = useCallback((amount: number, fee: number): number => {
    return Math.max(0, amount - fee);
  }, []);

  return {
    paymentMethods,
    loadingMethods,
    currentTransaction,
    transactions,
    loading,
    error,
    fetchPaymentMethods,
    createDeposit,
    createWithdraw,
    checkTransactionStatus,
    getTransactionHistory,
    cancelTransaction,
    formatCurrency,
    calculateNetAmount,
  };
};