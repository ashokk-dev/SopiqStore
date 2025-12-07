import React, { useState } from 'react';
import { X, AlertCircle, ChevronRight, Lock } from 'lucide-react';
import SopiqLogo from './SopiqLogo';

interface AdminLoginProps {
  isOpen: boolean;
  onClose: () => void;
  onLogin: () => void;
}

const AdminLogin: React.FC<AdminLoginProps> = ({ isOpen, onClose, onLogin }) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // 1. Try Secure Backend (Netlify)
      const response = await fetch('/.netlify/functions/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password })
      });

      // Handle 404 (Backend not found - Localhost fallback)
      if (response.status === 404) {
         if (password === 'admin123') {
           onLogin();
           setPassword('');
         } else {
           setError('Invalid access key (Local Mode)');
         }
         setLoading(false);
         return;
      }

      const data = await response.json();

      if (data.success) {
        onLogin();
        setPassword('');
      } else {
        setError(data.error || 'Invalid access key');
      }
    } catch (err) {
      console.error("Auth Error", err);
      setError('Connection failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div 
        className="absolute inset-0 bg-[#0f3d3e]/90 backdrop-blur-sm transition-opacity" 
        onClick={onClose}
      />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden animate-in zoom-in-95 duration-200 border border-[#c5a065]">
        <div className="p-6 text-center bg-[#0f3d3e]">
          <div className="flex justify-center mb-4">
            <SopiqLogo size="medium" />
          </div>
          <h2 className="text-xl font-bold text-[#c5a065] flex items-center justify-center gap-2">
            <Lock size={20} /> Merchant Access
          </h2>
          <p className="text-gray-300 text-sm mt-1">Secure Login</p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 pt-6">
          <div className="space-y-4">
            <div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter Access Key"
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-[#0f3d3e] focus:border-transparent outline-none transition-all text-center tracking-widest text-lg"
                autoFocus
              />
            </div>
            {error && (
              <div className="flex items-center justify-center text-red-600 text-sm bg-red-50 p-2 rounded-lg border border-red-100">
                <AlertCircle size={14} className="mr-1.5" />
                {error}
              </div>
            )}
            <button
              type="submit"
              disabled={loading}
              className={`w-full bg-[#0f3d3e] text-[#c5a065] py-3 rounded-lg font-bold hover:bg-[#0a2b2c] transition-all flex items-center justify-center group ${loading ? 'opacity-80' : ''}`}
            >
              {loading ? 'Verifying...' : (
                <>
                  Access Dashboard <ChevronRight size={16} className="ml-1 group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </div>
        </form>
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-white/50 hover:text-white p-1"
        >
          <X size={20} />
        </button>
      </div>
    </div>
  );
};

export default AdminLogin;