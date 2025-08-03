import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';
import { 
  ConnectionProvider, 
  WalletProvider as SolanaWalletProvider 
} from '@solana/wallet-adapter-react';
import { 
  PhantomWalletAdapter,
  SolflareWalletAdapter,
} from '@solana/wallet-adapter-wallets';
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui';
import { clusterApiUrl } from '@solana/web3.js';

// Require the adapter styles
require('@solana/wallet-adapter-react-ui/styles.css');

interface WalletContextType {
  network: string;
  setNetwork: (network: string) => void;
  gameBalance: number;
  walletBalance: number;
  totalUSDTBalance: number;
  refreshBalances: () => Promise<void>;
  isBalanceLoading: boolean;
  lastUpdated: Date | null;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export const useWalletContext = () => {
  const context = useContext(WalletContext);
  if (!context) {
    throw new Error('useWalletContext must be used within WalletProvider');
  }
  return context;
};

interface WalletProviderProps {
  children: React.ReactNode;
}

export const WalletProvider: React.FC<WalletProviderProps> = ({ children }) => {
  const [network, setNetwork] = useState<string>(
    process.env.NODE_ENV === 'production' 
      ? 'mainnet-beta' 
      : 'devnet'
  );
  
  const [gameBalance, setGameBalance] = useState(0);
  const [walletBalance, setWalletBalance] = useState(0);
  const [totalUSDTBalance, setTotalUSDTBalance] = useState(0);
  const [isBalanceLoading, setIsBalanceLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  // Configurar endpoint RPC
  const endpoint = useMemo(() => {
    if (network === 'mainnet-beta') {
      return process.env.NEXT_PUBLIC_RPC_URL || clusterApiUrl('mainnet-beta' as any);
    }
    return clusterApiUrl('devnet' as any);
  }, [network]);

  // Configurar wallets disponibles
  const wallets = useMemo(() => [
    new PhantomWalletAdapter(),
    new SolflareWalletAdapter(),
  ], []);

  const refreshBalances = async () => {
    setIsBalanceLoading(true);
    try {
      // TODO: Implementar lógica de actualización de balances
      setLastUpdated(new Date());
    } catch (error) {
      console.error('Error refreshing balances:', error);
    } finally {
      setIsBalanceLoading(false);
    }
  };

  const contextValue: WalletContextType = {
    network,
    setNetwork,
    gameBalance,
    walletBalance,
    totalUSDTBalance,
    refreshBalances,
    isBalanceLoading,
    lastUpdated,
  };

  return (
    <WalletContext.Provider value={contextValue}>
      <ConnectionProvider endpoint={endpoint}>
        <SolanaWalletProvider wallets={wallets} autoConnect>
          <WalletModalProvider>
            {children}
          </WalletModalProvider>
        </SolanaWalletProvider>
      </ConnectionProvider>
    </WalletContext.Provider>
  );
};