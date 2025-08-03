import { useState, useEffect, useCallback, useRef } from 'react';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { PublicKey } from '@solana/web3.js';
import { useSolanaProgram } from './useSolanaProgram';

interface BalanceData {
  // Balances en el wallet
  solBalance: number;
  usdtWalletBalance: number;
  
  // Balances en el juego (smart contract)
  gameBalance: number;
  lockedBalance: number;
  
  // Estados
  inGame: boolean;
  canWithdraw: boolean;
  
  // Totales calculados
  totalAvailable: number;
  potentialCashOut: number;
}

interface UseWalletBalanceReturn {
  balances: BalanceData;
  loading: boolean;
  error: string | null;
  
  // Funciones de actualización
  refreshBalances: () => Promise<void>;
  refreshSolBalance: () => Promise<void>;
  refreshUSDTBalance: () => Promise<void>;
  refreshGameBalance: () => Promise<void>;
  
  // Funciones de transacción
  deposit: (amount: number) => Promise<string>;
  withdraw: (amount: number) => Promise<string>;
  
  // Utilidades
  formatBalance: (amount: number, decimals?: number) => string;
  canAffordBet: (betAmount: number) => boolean;
}

export const useWalletBalance = (): UseWalletBalanceReturn => {
  const { connection } = useConnection();
  const { publicKey, connected } = useWallet();
  const { getPlayerBalance, deposit, withdraw } = useSolanaProgram();

  // Ref para evitar múltiples llamadas simultáneas
  const isRefreshing = useRef(false);
  
  // Ref para almacenar valores simulados de forma consistente
  const simulatedValues = useRef<{
    usdtBalance: number | null;
    lockedBalance: number | null;
    walletAddress: string | null;
  }>({
    usdtBalance: null,
    lockedBalance: null,
    walletAddress: null,
  });

  const [balances, setBalances] = useState<BalanceData>({
    solBalance: 0,
    usdtWalletBalance: 0,
    gameBalance: 0,
    lockedBalance: 0,
    inGame: false,
    canWithdraw: true,
    totalAvailable: 0,
    potentialCashOut: 0,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Formatear balance para mostrar
  const formatBalance = useCallback((amount: number, decimals: number = 3): string => {
    if (amount === 0) return '0.000';
    if (amount < 0.001) return '< 0.001';
    return amount.toFixed(decimals);
  }, []);

  // Verificar si puede pagar una apuesta
  const canAffordBet = useCallback((betAmount: number): boolean => {
    return balances.gameBalance >= betAmount && !balances.inGame;
  }, [balances.gameBalance, balances.inGame]);

  // Obtener balance de SOL
  const refreshSolBalance = useCallback(async () => {
    if (!publicKey || !connected) return;

    try {
      const balance = await connection.getBalance(publicKey);
      const solAmount = balance / 1e9; // Convertir lamports a SOL

      setBalances(prev => ({ ...prev, solBalance: solAmount }));
    } catch (err) {
      console.error('Error fetching SOL balance:', err);
      setError('Error fetching SOL balance');
    }
  }, [connection, publicKey, connected]);

  // Obtener balance de USDT en wallet (simulado de forma consistente)
  const refreshUSDTBalance = useCallback(async () => {
    if (!publicKey || !connected) return;

    try {
      const walletAddress = publicKey.toString();
      
      // Solo generar nuevo valor si es una wallet diferente o primera vez
      if (simulatedValues.current.walletAddress !== walletAddress) {
        simulatedValues.current.walletAddress = walletAddress;
        simulatedValues.current.usdtBalance = 100 + Math.random() * 50; // Entre 100-150 USDT
      }
      
      const usdtBalance = simulatedValues.current.usdtBalance!;
      
      setBalances(prev => ({ ...prev, usdtWalletBalance: usdtBalance }));
    } catch (err) {
      console.error('Error fetching USDT balance:', err);
      setError('Error fetching USDT balance');
    }
  }, [publicKey, connected]);

  // Obtener balance en el juego (smart contract)
  const refreshGameBalance = useCallback(async () => {
    if (!publicKey || !connected) return;

    try {
      const playerBalance = await getPlayerBalance(publicKey);
      
      const walletAddress = publicKey.toString();
      
      // Solo generar nuevo valor si es una wallet diferente o primera vez
      if (simulatedValues.current.walletAddress !== walletAddress) {
        simulatedValues.current.lockedBalance = Math.random() < 0.3 ? Math.random() * 5 : 0; // 30% chance de estar en juego
      }
      
      const lockedBalance = simulatedValues.current.lockedBalance || 0;
      const totalAvailable = playerBalance;
      const potentialCashOut = (lockedBalance + playerBalance) * 0.9;

      setBalances(prev => ({
        ...prev,
        gameBalance: playerBalance,
        lockedBalance,
        inGame: lockedBalance > 0,
        canWithdraw: lockedBalance === 0,
        totalAvailable,
        potentialCashOut,
      }));
    } catch (err) {
      console.error('Error fetching game balance:', err);
      setError('Error fetching game balance');
    }
  }, [publicKey, connected, getPlayerBalance]);

  // Actualizar todos los balances (con protección contra múltiples llamadas)
  const refreshBalances = useCallback(async () => {
    if (!connected || !publicKey) {
      // Reset valores cuando se desconecta
      simulatedValues.current = {
        usdtBalance: null,
        lockedBalance: null,
        walletAddress: null,
      };
      
      setBalances({
        solBalance: 0,
        usdtWalletBalance: 0,
        gameBalance: 0,
        lockedBalance: 0,
        inGame: false,
        canWithdraw: true,
        totalAvailable: 0,
        potentialCashOut: 0,
      });
      return;
    }

    // Evitar múltiples refreshes simultáneos
    if (isRefreshing.current) return;
    
    isRefreshing.current = true;
    setLoading(true);
    setError(null);

    try {
      await Promise.all([
        refreshSolBalance(),
        refreshUSDTBalance(),
        refreshGameBalance(),
      ]);
    } catch (err) {
      setError('Error refreshing balances');
      console.error('Error in refreshBalances:', err);
    } finally {
      setLoading(false);
      isRefreshing.current = false;
    }
  }, [connected, publicKey, refreshSolBalance, refreshUSDTBalance, refreshGameBalance]);

  // Función de depósito con actualización optimista
  const handleDeposit = useCallback(async (amount: number): Promise<string> => {
    if (!connected || !publicKey) {
      throw new Error('Wallet not connected');
    }

    setLoading(true);
    setError(null);

    try {
      const txHash = await deposit(amount);
      
      // Actualización optimista de balances
      setBalances(prev => ({
        ...prev,
        usdtWalletBalance: Math.max(0, prev.usdtWalletBalance - amount),
        gameBalance: prev.gameBalance + amount,
        totalAvailable: prev.totalAvailable + amount
      }));

      // Actualizar valores simulados
      if (simulatedValues.current.usdtBalance !== null) {
        simulatedValues.current.usdtBalance = Math.max(0, simulatedValues.current.usdtBalance - amount);
      }

      return txHash;
    } catch (err: any) {
      setError(err.message || 'Error during deposit');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [deposit, connected, publicKey]);

  // Función de retiro con actualización optimista
  const handleWithdraw = useCallback(async (amount: number): Promise<string> => {
    if (!connected || !publicKey) {
      throw new Error('Wallet not connected');
    }

    if (!balances.canWithdraw) {
      throw new Error('Cannot withdraw while in game');
    }

    if (balances.gameBalance < amount) {
      throw new Error('Insufficient game balance');
    }

    setLoading(true);
    setError(null);

    try {
      const txHash = await withdraw(amount);
      
      // Actualización optimista de balances
      setBalances(prev => ({
        ...prev,
        gameBalance: Math.max(0, prev.gameBalance - amount),
        usdtWalletBalance: prev.usdtWalletBalance + amount,
        totalAvailable: Math.max(0, prev.totalAvailable - amount)
      }));

      // Actualizar valores simulados
      if (simulatedValues.current.usdtBalance !== null) {
        simulatedValues.current.usdtBalance += amount;
      }

      return txHash;
    } catch (err: any) {
      setError(err.message || 'Error during withdrawal');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [withdraw, balances.canWithdraw, balances.gameBalance, connected, publicKey]);

  // Actualizar balances cuando se conecta/desconecta wallet
  useEffect(() => {
    refreshBalances();
  }, [connected, publicKey]);

  // Actualizar balances cada 30 segundos si está conectado (pero no si ya está cargando)
  useEffect(() => {
    if (!connected) return;

    const interval = setInterval(() => {
      if (!isRefreshing.current) {
        refreshBalances();
      }
    }, 30000);

    return () => clearInterval(interval);
  }, [connected, refreshBalances]);

  return {
    balances,
    loading,
    error,
    refreshBalances,
    refreshSolBalance,
    refreshUSDTBalance,
    refreshGameBalance,
    deposit: handleDeposit,
    withdraw: handleWithdraw,
    formatBalance,
    canAffordBet,
  };
};