import React, { useState } from 'react';
import { Terminal, ShieldCheck, Key, User, Cpu } from 'lucide-react';

export default function Login({ onLoginSuccess }) {
  const [rollNumber, setRollNumber] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!rollNumber || !password) return;

    try {
      setLoading(true);
      setError(null);

      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ rollNumber, password })
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Authentication handshake failed.');
      }

      const data = await res.json();
      
      // Store token and user details in localStorage
      localStorage.setItem('stakeup_token', data.token);
      localStorage.setItem('stakeup_user', JSON.stringify(data.student));

      onLoginSuccess(data.student);

    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickSelect = (roll, pwd) => {
    setRollNumber(roll);
    setPassword(pwd);
  };

  return (
    <div className="min-h-screen bg-cyber-bg text-cyber-text-bright flex items-center justify-center p-4 scanlines grid-mesh relative">
      
      {/* Glow lines */}
      <div className="absolute top-10 left-10 w-24 h-24 border-t-2 border-l-2 border-cyber-mint/30 pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-24 h-24 border-b-2 border-r-2 border-cyber-mint/30 pointer-events-none" />

      <div className="max-w-md w-full space-y-6">
        
        {/* Logo Title */}
        <div className="text-center space-y-2">
          <div className="mx-auto w-12 h-12 rounded border border-cyber-mint bg-cyber-mint/5 flex items-center justify-center shadow-[0_0_15px_rgba(0,255,102,0.2)] animate-pulse">
            <Terminal className="w-6 h-6 text-cyber-mint" />
          </div>
          <h1 className="text-2xl font-display uppercase tracking-widest text-cyber-text-bright">
            STAKEUP <span className="text-cyber-mint">//</span> SIGN_IN
          </h1>
          <p className="text-[10px] font-tech text-cyber-text-dim uppercase tracking-wider">
            CAMPUS ACCOUNTABILITY & TRANSACTION NODE
          </p>
        </div>

        {/* Login Form Box */}
        <div className="tactile-panel border-cyber-border rounded-xl p-6 bg-cyber-panel/40 relative overflow-hidden shadow-2xl">
          <div className="absolute inset-0 grid-mesh opacity-10 pointer-events-none" />
          
          <form onSubmit={handleSubmit} className="space-y-5 text-left">
            {/* Roll Number Input */}
            <div className="space-y-1">
              <label className="text-[9px] font-tech text-cyber-text-dim uppercase tracking-wider flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-cyber-mint" />
                ROLL NUMBER / IDENTIFIER
              </label>
              <input 
                type="text"
                required
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
                placeholder="e.g. 21A91A0501"
                className="w-full bg-cyber-bg border border-cyber-border text-cyber-text-bright rounded px-3 py-2 text-xs focus:border-cyber-mint focus:outline-none font-tech uppercase"
              />
            </div>

            {/* Password Input */}
            <div className="space-y-1">
              <label className="text-[9px] font-tech text-cyber-text-dim uppercase tracking-wider flex items-center gap-1">
                <Key className="w-3.5 h-3.5 text-cyber-mint" />
                ACCESS PASSWORD
              </label>
              <input 
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-cyber-bg border border-cyber-border text-cyber-text-bright rounded px-3 py-2 text-xs focus:border-cyber-mint focus:outline-none font-tech"
              />
            </div>

            {/* Error Message */}
            {error && (
              <div className="p-3 bg-rose-950/20 border border-rose-900/40 text-[10px] text-rose-400 font-tech flex items-center gap-2 rounded">
                <ShieldCheck className="w-4 h-4 text-rose-500 shrink-0" />
                <span>{error.toUpperCase()}</span>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 border border-cyber-mint bg-cyber-mint/10 hover:bg-cyber-mint/20 text-cyber-mint rounded font-tech text-xs font-bold uppercase tracking-widest transition-all duration-200 shadow-[0_0_15px_rgba(0,255,102,0.1)] flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <>
                  <Cpu className="w-4 h-4 animate-spin" />
                  AUTHENTICATING...
                </>
              ) : (
                'ESTABLISH LINK'
              )}
            </button>
          </form>
        </div>

        {/* Credentials Sandbox Helper */}
        <div className="tactile-panel border-cyber-border/40 rounded-xl p-4 bg-cyber-card/10 text-left space-y-3">
          <p className="text-[9px] font-tech text-cyber-amber uppercase tracking-wider font-bold">
            ⚡ SANDBOX AUTHENTICATOR GUIDE (EVALUATION SEEDS)
          </p>
          <div className="divide-y divide-cyber-border/10 text-[9px] font-tech text-cyber-text-dim">
            <div className="py-1.5 flex justify-between items-center">
              <span>ALEX MERCER (STUDENT)</span>
              <button 
                onClick={() => handleQuickSelect('21A91A0501', 'password')}
                className="text-cyber-mint border border-cyber-mint/20 hover:bg-cyber-mint/10 px-2 py-0.5 rounded cursor-pointer uppercase"
              >
                21A91A0501
              </button>
            </div>
            <div className="py-1.5 flex justify-between items-center">
              <span>SARAH CONNOR (STUDENT)</span>
              <button 
                onClick={() => handleQuickSelect('21A91A0502', 'password')}
                className="text-cyber-mint border border-cyber-mint/20 hover:bg-cyber-mint/10 px-2 py-0.5 rounded cursor-pointer uppercase"
              >
                21A91A0502
              </button>
            </div>
            <div className="py-1.5 flex justify-between items-center">
              <span>CHEF RAMSAY (CANTEEN STAFF)</span>
              <button 
                onClick={() => handleQuickSelect('STAFF01', 'password')}
                className="text-cyber-amber border border-cyber-amber/20 hover:bg-cyber-amber/10 px-2 py-0.5 rounded cursor-pointer uppercase"
              >
                STAFF01
              </button>
            </div>
            <div className="py-1.5 flex justify-between items-center">
              <span>CHARLES XAVIER (FACULTY)</span>
              <button 
                onClick={() => handleQuickSelect('FACULTY01', 'password')}
                className="text-fuchsia-400 border border-fuchsia-500/20 hover:bg-fuchsia-450/10 px-2 py-0.5 rounded cursor-pointer uppercase"
              >
                FACULTY01
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
