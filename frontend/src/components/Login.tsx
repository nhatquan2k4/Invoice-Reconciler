'use client';

import { useState } from 'react';
import Image from 'next/image';
import { KeyRound, ArrowRight, Loader2 } from 'lucide-react';

interface LoginProps {
  onLoginSuccess: () => void;
}

export default function Login({ onLoginSuccess }: LoginProps) {
  const [apiKey, setApiKey] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey }),
      });

      const data = await response.json();

      if (data.keyStatus === 'valid') {
        localStorage.setItem('apiKey', apiKey);
        if (data.projectId) localStorage.setItem('project_id', data.projectId);
        if (data.organizationId) localStorage.setItem('organization_id', data.organizationId);
        onLoginSuccess();
      } else {
        setError('Invalid API key. Please check and try again.');
      }
    } catch {
      setError('Connection error. Make sure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070b14] flex items-center justify-center relative overflow-hidden">
      {/* Background glow orbs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Card */}
      <div className="relative w-full max-w-sm mx-4">
        <div className="bg-white/[0.04] backdrop-blur-xl border border-white/[0.08] rounded-2xl p-8 shadow-2xl shadow-black/50">
          {/* Logo + Title */}
          <div className="flex flex-col items-center mb-8">
            <div className="w-14 h-14 relative mb-4 bg-white/[0.06] rounded-xl p-2 border border-white/[0.08]">
              <Image src="/logo.png" alt="Logo" fill className="object-contain p-1" />
            </div>
            <h1 className="text-xl font-bold text-white tracking-tight">Invoice Reconciler</h1>
            <p className="text-sm text-white/40 mt-1 text-center">
              Enter your LlamaCloud API key to continue
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <div className="absolute inset-y-0 left-3.5 flex items-center pointer-events-none">
                <KeyRound size={15} className="text-white/30" />
              </div>
              <input
                id="api-key"
                type="text"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="llx-..."
                required
                className="w-full bg-white/[0.05] border border-white/[0.10] text-white placeholder-white/25 rounded-xl pl-10 pr-4 py-3 text-sm outline-none focus:border-blue-500/50 focus:bg-white/[0.07] transition-all duration-200"
              />
            </div>

            {error && (
              <div className="flex items-start gap-2 px-3 py-2.5 rounded-lg bg-red-500/10 border border-red-500/20 animate-fade-in">
                <span className="text-red-400 text-xs leading-5">{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !apiKey.trim()}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-semibold text-sm text-white bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200 shadow-lg shadow-blue-500/20"
            >
              {loading ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  <span>Validating...</span>
                </>
              ) : (
                <>
                  <span>Continue</span>
                  <ArrowRight size={15} />
                </>
              )}
            </button>
          </form>

          <p className="text-center text-xs text-white/25 mt-6">
            Key is stored locally in your browser only
          </p>
        </div>
      </div>
    </div>
  );
}
