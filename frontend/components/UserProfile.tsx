import React, { useState } from 'react';
import { useAuth } from '../providers/AuthProvider';

interface UserProfileProps {
  className?: string;
  compact?: boolean;
  showDropdown?: boolean;
}

const UserProfile: React.FC<UserProfileProps> = ({
  className = '',
  compact = false,
  showDropdown = true,
}) => {
  const { user, loading, signOut } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);

  if (loading) {
    return (
      <div className={`flex items-center space-x-2 ${className}`}>
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
        <span className="text-gray-300">Cargando...</span>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  if (compact) {
    return (
      <div className={`flex items-center space-x-2 ${className}`}>
        <img
          src={user.picture}
          alt={user.name}
          className="w-8 h-8 rounded-full border-2 border-gray-600"
        />
        <div className="hidden sm:block">
          <div className="text-sm font-medium text-white">{user.name}</div>
          <div className="text-xs text-green-400">${user.balance.toFixed(2)} USD</div>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative ${className}`}>
      <button
        onClick={() => setDropdownOpen(!dropdownOpen)}
        className="flex items-center space-x-3 p-2 rounded-lg bg-gray-800 hover:bg-gray-700 transition-colors w-full text-left"
      >
        <img
          src={user.picture}
          alt={user.name}
          className="w-10 h-10 rounded-full border-2 border-gray-600"
        />
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium text-white truncate">{user.name}</div>
          <div className="text-xs text-gray-400 truncate">{user.email}</div>
        </div>
        {showDropdown && (
          <div className="text-gray-400">
            <svg
              className={`w-4 h-4 transform transition-transform ${
                dropdownOpen ? 'rotate-180' : ''
              }`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        )}
      </button>

      {/* Dropdown Menu */}
      {showDropdown && dropdownOpen && (
        <div className="absolute top-full right-0 mt-2 w-80 bg-gray-800 border border-gray-600 rounded-lg shadow-lg z-50">
          {/* User Info Section */}
          <div className="p-4 border-b border-gray-600">
            <div className="flex items-center space-x-3">
              <img
                src={user.picture}
                alt={user.name}
                className="w-12 h-12 rounded-full border-2 border-gray-600"
              />
              <div>
                <div className="font-medium text-white">{user.name}</div>
                <div className="text-sm text-gray-400">{user.email}</div>
                {user.isVerified && (
                  <div className="flex items-center space-x-1 text-xs text-green-400">
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    <span>Verificado</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Balance Section */}
          <div className="p-4 border-b border-gray-600">
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center">
                <div className="text-lg font-bold text-green-400">
                  ${user.balance.toFixed(2)}
                </div>
                <div className="text-xs text-gray-400">Balance Disponible</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold text-yellow-400">
                  ${user.lockedBalance.toFixed(2)}
                </div>
                <div className="text-xs text-gray-400">En Juego</div>
              </div>
            </div>
          </div>

          {/* Stats Section */}
          <div className="p-4 border-b border-gray-600">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div>
                <div className="text-sm font-semibold text-blue-400">
                  {user.gamesPlayed}
                </div>
                <div className="text-xs text-gray-400">Partidas</div>
              </div>
              <div>
                <div className="text-sm font-semibold text-green-400">
                  ${user.totalDeposited.toFixed(0)}
                </div>
                <div className="text-xs text-gray-400">Depositado</div>
              </div>
              <div>
                <div className="text-sm font-semibold text-purple-400">
                  ${user.totalWithdrawn.toFixed(0)}
                </div>
                <div className="text-xs text-gray-400">Retirado</div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="p-4 space-y-2">
            <button
              onClick={() => {
                setDropdownOpen(false);
                // Navigate to profile settings
                window.location.href = '/profile';
              }}
              className="w-full flex items-center space-x-2 px-3 py-2 text-left text-gray-300 hover:text-white hover:bg-gray-700 rounded transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              <span>Configuración</span>
            </button>

            <button
              onClick={() => {
                setDropdownOpen(false);
                // Navigate to transaction history
                window.location.href = '/transactions';
              }}
              className="w-full flex items-center space-x-2 px-3 py-2 text-left text-gray-300 hover:text-white hover:bg-gray-700 rounded transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <span>Historial</span>
            </button>

            <button
              onClick={() => {
                setDropdownOpen(false);
                // Navigate to support
                window.location.href = '/support';
              }}
              className="w-full flex items-center space-x-2 px-3 py-2 text-left text-gray-300 hover:text-white hover:bg-gray-700 rounded transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>Soporte</span>
            </button>

            <div className="border-t border-gray-600 pt-2">
              <button
                onClick={() => {
                  setDropdownOpen(false);
                  signOut();
                }}
                className="w-full flex items-center space-x-2 px-3 py-2 text-left text-red-400 hover:text-red-300 hover:bg-red-900/20 rounded transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                <span>Cerrar Sesión</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Click outside to close dropdown */}
      {dropdownOpen && (
        <div 
          className="fixed inset-0 z-40" 
          onClick={() => setDropdownOpen(false)}
        />
      )}
    </div>
  );
};

export default UserProfile;