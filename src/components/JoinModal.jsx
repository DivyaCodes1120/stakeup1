import React from 'react';
import { X, Lock, ShieldAlert, Star, Coins } from 'lucide-react';

export default function JoinModal({ challenge, onClose, onConfirm, loading }) {
  if (!challenge) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-cyber-bg/85 backdrop-blur-sm scanlines">
      {/* Modal Container */}
      <div 
        className="tactile-panel border-cyber-border rounded-xl max-w-lg w-full bg-cyber-panel p-6 shadow-2xl relative animate-scale-up overflow-hidden"
      >
        <div className="absolute inset-0 grid-mesh opacity-10 pointer-events-none" />

        {/* Top Header Corner LED Decors */}
        <div className="absolute top-2 left-2 w-2 h-2 rounded-full bg-cyber-amber animate-pulse" />
        <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-cyber-border" />

        {/* Close Button */}
        <button 
          onClick={onClose}
          disabled={loading}
          className="absolute top-4 right-4 text-cyber-text-dim hover:text-cyber-text-bright border border-cyber-border/40 hover:border-cyber-border rounded p-1 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="text-left space-y-2 border-b border-cyber-border/40 pb-4 pr-8">
          <span className="text-[10px] font-tech text-cyber-amber tracking-wider bg-cyber-amber/10 border border-cyber-amber/30 px-2.5 py-0.5 rounded uppercase">
            SECURE_VAULT_LOCK_AUTH
          </span>
          <h3 className="text-xl font-bold text-cyber-text-bright mt-2">
            Join Challenge: {challenge.title}
          </h3>
        </div>

        {/* Body content */}
        <div className="py-5 space-y-6 text-left">
          <p className="text-xs text-cyber-text-dim leading-relaxed">
            {challenge.description}
          </p>

          {/* Staking Payout Ledger Overview */}
          <div className="grid grid-cols-2 gap-4">
            {/* Stake cost */}
            <div className="tactile-panel border-cyber-mint/30 rounded-lg p-3 bg-cyber-mint/5 flex items-center gap-3">
              <div className="p-2 bg-cyber-mint/10 rounded border border-cyber-mint/30 text-cyber-mint">
                <Coins className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[9px] font-tech text-cyber-text-dim uppercase">STAKE REQUIRED</p>
                <p className="text-lg font-display text-cyber-mint tracking-wider">${challenge.stakeRequired} STK</p>
              </div>
            </div>

            {/* Reward credits */}
            <div className="tactile-panel border-cyber-amber/30 rounded-lg p-3 bg-cyber-amber/5 flex items-center gap-3">
              <div className="p-2 bg-cyber-amber/10 rounded border border-cyber-amber/30 text-cyber-amber">
                <Star className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[9px] font-tech text-cyber-text-dim uppercase">REWARD PAYOUT</p>
                <p className="text-lg font-display text-cyber-amber tracking-wider">+{challenge.rewardCreditsOnSuccess} CRD</p>
              </div>
            </div>
          </div>

          {/* Staking rules ledger */}
          <div className="p-4 rounded-lg bg-cyber-card/60 border border-cyber-border space-y-3">
            <h5 className="text-[10px] font-tech text-cyber-text-bright tracking-wider uppercase flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-cyber-amber" />
              STAKING_OUTCOMES_CLAUSE
            </h5>
            
            <ul className="space-y-2 text-[11px] text-cyber-text-dim list-disc pl-4 leading-relaxed">
              <li>
                <strong className="text-cyber-mint">SUCCESS:</strong> Verifying completion before the deadline recovers your <span className="text-cyber-text-bright">${challenge.stakeRequired} STK</span> and credits <span className="text-cyber-amber">+{challenge.rewardCreditsOnSuccess} Reward Credits</span>.
              </li>
              <li>
                <strong className="text-rose-400">FAILURE:</strong> Failing to verify or missing the deadline will cause your <span className="text-rose-400">${challenge.stakeRequired} STK</span> stake to be forfeited.
              </li>
            </ul>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-cyber-border/40">
          <button 
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 border border-cyber-border rounded font-tech text-xs uppercase tracking-wider text-cyber-text-dim hover:text-cyber-text-bright hover:border-cyber-border transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button 
            onClick={() => onConfirm(challenge.id)}
            disabled={loading}
            className="px-5 py-2 border border-cyber-mint bg-cyber-mint/10 hover:bg-cyber-mint/20 text-cyber-mint rounded font-tech text-xs font-bold uppercase tracking-wider transition-all duration-200 shadow-[0_0_15px_rgba(0,255,102,0.1)] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Lock className="w-3.5 h-3.5" />
            Confirm & Lock Stake
          </button>
        </div>
      </div>
    </div>
  );
}
