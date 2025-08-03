import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface User {
  id: string;
  email: string;
  name: string;
  picture: string;
  balance: number;
  lockedBalance: number;
  totalDeposited: number;
  totalWithdrawn: number;
  gamesPlayed: number;
  isVerified: boolean;
  createdAt: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  error: string | null;
  
  // Auth functions
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  
  // Balance functions
  refreshBalance: () => Promise<void>;
  updateBalance: (newBalance: number) => void;
  lockBalance: (amount: number) => void;
  unlockBalance: (amount: number) => void;
  
  // User functions
  updateUserProfile: (updates: Partial<User>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(false); // Cambié a false para desarrollo
  const [error, setError] = useState<string | null>(null);

  // Simulación de usuario para desarrollo (eliminar en producción)
  useEffect(() => {
    // Simular usuario logueado para desarrollo
    const simulateUser = () => {
      const mockUser: User = {
        id: 'dev-user-123',
        email: 'developer@test.com',
        name: 'Usuario Desarrollo',
        picture: 'https://via.placeholder.com/64',
        balance: 25.50,
        lockedBalance: 0,
        totalDeposited: 100.0,
        totalWithdrawn: 50.0,
        gamesPlayed: 5,
        isVerified: true,
        createdAt: new Date().toISOString(),
      };
      
      setUser(mockUser);
    };

    // Auto-login para desarrollo
    setTimeout(simulateUser, 1000);
  }, []);

  // Iniciar sesión con Google (simulado)
  const signInWithGoogle = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Simular login
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const mockUser: User = {
        id: 'google-user-456',
        email: 'user@gmail.com',
        name: 'Usuario Google',
        picture: 'https://lh3.googleusercontent.com/a/default-user=s64-c',
        balance: 50.0,
        lockedBalance: 0,
        totalDeposited: 50.0,
        totalWithdrawn: 0,
        gamesPlayed: 0,
        isVerified: true,
        createdAt: new Date().toISOString(),
      };
      
      setUser(mockUser);
    } catch (error: any) {
      setError('Error en el login simulado');
    } finally {
      setLoading(false);
    }
  };

  // Cerrar sesión
  const signOut = async () => {
    setLoading(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 500));
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  // Actualizar balance
  const refreshBalance = async () => {
    if (!user) return;
    
    // Simular actualización
    await new Promise(resolve => setTimeout(resolve, 500));
  };

  // Actualizar balance localmente
  const updateBalance = (newBalance: number) => {
    setUser(prev => prev ? { ...prev, balance: newBalance } : null);
  };

  // Bloquear balance para juego
  const lockBalance = (amount: number) => {
    setUser(prev => {
      if (!prev || prev.balance < amount) return prev;
      
      return {
        ...prev,
        balance: prev.balance - amount,
        lockedBalance: prev.lockedBalance + amount,
      };
    });
  };

  // Desbloquear balance
  const unlockBalance = (amount: number) => {
    setUser(prev => {
      if (!prev) return prev;
      
      return {
        ...prev,
        balance: prev.balance + amount,
        lockedBalance: Math.max(0, prev.lockedBalance - amount),
      };
    });
  };

  // Actualizar perfil
  const updateUserProfile = async (updates: Partial<User>) => {
    if (!user) return;
    
    setUser(prev => prev ? { ...prev, ...updates } : null);
  };

  const value: AuthContextType = {
    user,
    loading,
    error,
    signInWithGoogle,
    signOut,
    refreshBalance,
    updateBalance,
    lockBalance,
    unlockBalance,
    updateUserProfile,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// Hook para usar el contexto
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};