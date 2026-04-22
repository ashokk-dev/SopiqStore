import React, { useState } from 'react';
import { X, AlertCircle, ChevronRight, Lock, ShieldCheck, Key } from 'lucide-react';
import SopiqLogo from './SopiqLogo';
import { auth } from '../services/firebase';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';

interface AdminLoginProps {
  isOpen: boolean;
  onClose: () => void;
  onLogin: () => void;
}

const AdminLogin: React.FC<AdminLoginProps> = ({ isOpen, onClose, onLogin }) => {
  const [step, setStep] = useState<'AUTH' | 'KEY'>('AUTH');
  const [accessKey, setAccessKey] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError('');
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      if (result.user.email === 'ashokkambali299@gmail.com') {
        setStep('KEY');
      } else {
        setError('Access Denied: You are not the authorized merchant.');
      }
    } catch (e: any) {
      if (e.code === 'auth/unauthorized-domain') {
        const currentDomain = window.location.hostname;
        setError(`Domain Unauthorized: Please add "${currentDomain}" to your Authorized Domains in Firebase Console > Authentication > Settings.`);
      } else {
        setError(e.message || 'Verification failed');
      }
    } finally {
      setLoading(false);
    }
  };

  const verifyMerchantKey = (e: React.FormEvent) => {
    e.preventDefault();
    // This provides the "Lock" experience you requested
    if (accessKey === 'admin123') {
      onLogin();
      onClose();
      setStep('AUTH');
      setAccessKey('');
    } else {
      setError('Invalid Merchant Vault Key');
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div 
        className="absolute inset-0 bg-[#0f3d3e]/95 backdrop-blur-md transition-opacity" 
        onClick={onClose}
      />
      
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden animate-in zoom-in-95 duration-200 border-2 border-[#c5a065]">
        <div className="p-6 text-center bg-[#0f3d3e]">
          <div className="flex justify-center mb-4">
             <div className="bg-white/10 p-3 rounded-full border border-[#c5a065]/30">
                <SopiqLogo size="medium" />
             </div>
          </div>
          <h2 className="text-xl font-black text-[#c5a065] flex items-center justify-center gap-2 uppercase tracking-widest">
            {step === 'AUTH' ? <Lock size={20} /> : <ShieldCheck size={20} />} Merchant Vault
          </h2>
        </div>

        <div className="p-8">
          {step === 'AUTH' ? (
            <div className="space-y-6">
              <div className="text-center space-y-2">
                <p className="text-gray-900 font-bold text-sm">Step 1: Identity Check</p>
                <p className="text-gray-500 text-xs">Sign in with your verified merchant account.</p>
              </div>

              <button
                onClick={handleGoogleLogin}
                disabled={loading}
                className="w-full flex items-center justify-center gap-3 bg-white border-2 border-gray-100 py-3 rounded-xl font-bold hover:border-[#0f3d3e] hover:shadow-lg transition-all disabled:opacity-50"
              >
                <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-5 h-5" referrerPolicy="no-referrer" />
                {loading ? 'Verifying...' : 'Authenticate Google'}
              </button>
            </div>
          ) : (
            <form onSubmit={verifyMerchantKey} className="space-y-6 animate-in slide-in-from-right-4">
               <div className="text-center space-y-2">
                <p className="text-[#0f3d3e] font-black text-sm">Step 2: Unlock Vault</p>
                <p className="text-gray-500 text-xs">Enter your Merchant Access Key to proceed.</p>
              </div>

              <div className="relative">
                <Key className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="password"
                  value={accessKey}
                  onChange={(e) => setAccessKey(e.target.value)}
                  placeholder="Vault Key"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border-2 border-gray-100 focus:border-[#0f3d3e] focus:ring-0 outline-none font-mono text-center tracking-[0.5em] text-lg font-bold"
                  autoFocus
                />
              </div>

              <button
                type="submit"
                className="w-full bg-[#0f3d3e] text-[#c5a065] py-4 rounded-xl font-black uppercase tracking-widest hover:bg-[#0a2b2c] transition-all shadow-xl flex items-center justify-center gap-2 group"
              >
                Open Dashboard <ChevronRight size={18} className="group-hover:translate-x-1 transition-transform" />
              </button>
            </form>
          )}

          {error && (
            <div className="mt-6 flex items-start text-red-600 text-xs font-bold bg-red-50 p-3 rounded-xl border border-red-100">
              <AlertCircle size={14} className="mr-2 flex-shrink-0 mt-0.5" />
              {error}
            </div>
          )}
        </div>
        
        <div className="p-4 bg-gray-50 border-t flex justify-center">
            <span className="text-[10px] text-gray-400 font-bold tracking-tighter uppercase">Secured by Sopiq Vault v2.0</span>
        </div>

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
