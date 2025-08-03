import { useState, useCallback, useMemo } from 'react';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { PublicKey, Transaction, SystemProgram } from '@solana/web3.js';
import { Program, AnchorProvider, web3, BN } from '@coral-xyz/anchor';
import { 
  TOKEN_PROGRAM_ID, 
  getAssociatedTokenAddress, 
  createAssociatedTokenAccountInstruction,
  getAccount 
} from '@solana/spl-token';

interface PlayerAccountData {
  owner: PublicKey;
  balance: number;
  lockedBalance: number;
  inGame: boolean;
}

export const useSolanaProgram = () => {
  const { connection } = useConnection();
  const { publicKey, sendTransaction } = useWallet();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Constantes del programa
  const PROGRAM_ID = new PublicKey(process.env.NEXT_PUBLIC_PROGRAM_ID || "AGARpUbKTLbP7dQKsiqRKCvEaVzV4hqz8YczVHTcv8fA");
  const USDT_MINT = new PublicKey(process.env.NEXT_PUBLIC_USDT_MINT || "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB");
  const DECIMALS = 6; // USDT tiene 6 decimales

  // Utility functions
  const convertToLamports = (amount: number): BN => {
    return new BN(amount * Math.pow(10, DECIMALS));
  };

  const convertFromLamports = (lamports: BN): number => {
    return lamports.toNumber() / Math.pow(10, DECIMALS);
  };

  // Obtener direcciones derivadas
  const getPlayerAccountAddress = async (playerPubkey: PublicKey): Promise<PublicKey> => {
    const [playerAccount] = await PublicKey.findProgramAddress(
      [Buffer.from("player"), playerPubkey.toBuffer()],
      PROGRAM_ID
    );
    return playerAccount;
  };

  const getGameStateAddress = async (): Promise<PublicKey> => {
    const [gameState] = await PublicKey.findProgramAddress(
      [Buffer.from("game_state")],
      PROGRAM_ID
    );
    return gameState;
  };

  const getPlayerBalance = async (playerPubkey: PublicKey): Promise<number> => {
    if (!connection) return 0;

    try {
      const playerAccount = await getPlayerAccountAddress(playerPubkey);
      
      // TODO: Implementar lectura del programa cuando esté desplegado
      // Por ahora retornamos 0
      return 0;
    } catch (err: any) {
      console.error('Error fetching player balance:', err);
      return 0;
    }
  };

  const deposit = async (amount: number): Promise<string> => {
    if (!publicKey) throw new Error('Wallet not connected');

    setLoading(true);
    setError(null);

    try {
      // TODO: Implementar cuando el programa esté desplegado
      console.log('Depositing:', amount, 'USDT');
      
      // Simular transacción por ahora
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      return "simulated_transaction_hash";
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const withdraw = async (amount: number): Promise<string> => {
    if (!publicKey) throw new Error('Wallet not connected');

    setLoading(true);
    setError(null);

    try {
      // TODO: Implementar cuando el programa esté desplegado
      console.log('Withdrawing:', amount, 'USDT');
      
      // Simular transacción por ahora
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      return "simulated_transaction_hash";
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const startGame = async (betAmount: number): Promise<string> => {
    if (!publicKey) throw new Error('Wallet not connected');

    setLoading(true);
    setError(null);

    try {
      console.log('Starting game with bet:', betAmount, 'USDT');
      
      // Simular transacción por ahora
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      return "simulated_game_start_hash";
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const cashOut = async (): Promise<string> => {
    if (!publicKey) throw new Error('Wallet not connected');

    setLoading(true);
    setError(null);

    try {
      console.log('Cashing out from game');
      
      // Simular transacción por ahora
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      return "simulated_cashout_hash";
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    // State
    loading,
    error,

    // Main functions
    deposit,
    withdraw,
    startGame,
    cashOut,

    // Utility functions
    getPlayerBalance,
    convertToLamports,
    convertFromLamports,
    getPlayerAccountAddress,
    getGameStateAddress,

    // Clear error
    clearError: () => setError(null)
  };
};