import React, { useState, useEffect } from 'react';
import { Cpu, CheckCircle } from 'lucide-react';

export default function SystemConfigPanel({ initialConfig, onSaveConfig }) {
  const [maxBoost, setMaxBoost] = useState(5);
  const [minAttendance, setMinAttendance] = useState(70);
  const [maxStake, setMaxStake] = useState(120);
  const [maxActive, setMaxActive] = useState(3);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    if (initialConfig) {
      setMaxBoost(initialConfig.maxAttendanceBoostPerSemester);
      setMinAttendance(initialConfig.minBaselineAttendanceRequired);
      setMaxStake(initialConfig.maxStakeAmountPerChallenge);
      setMaxActive(initialConfig.maxActiveChallengesPerStudent);
    }
  }, [initialConfig]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedSuccess(false);
    
    await onSaveConfig({
      maxAttendanceBoostPerSemester: Number(maxBoost),
      minBaselineAttendanceRequired: Number(minAttendance),
      maxStakeAmountPerChallenge: Number(maxStake),
      maxActiveChallengesPerStudent: Number(maxActive)
    });

    setSaving(false);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  return (
    <div className="tactile-panel border-cyber-border rounded-xl p-6 bg-cyber-panel/40 text-left">
      <div className="flex items-center justify-between pb-4 border-b border-cyber-border/40 mb-6">
        <h3 className="text-sm font-tech text-cyber-text-bright tracking-wider uppercase flex items-center gap-2">
          <Cpu className="w-5 h-5 text-cyber-mint animate-pulse" />
          SYSTEM_ABUSE_PREVENTION_CAPS
        </h3>
        <span className="text-[10px] font-tech text-cyber-text-dim uppercase">
          RULESET: v1.0.4_ACTIVE
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Cap 1: Max Active Challenges */}
          <div className="p-4 rounded-lg bg-cyber-card/30 border border-cyber-border space-y-2">
            <label className="text-[11px] font-tech text-cyber-mint uppercase tracking-wider block font-bold">
              Max Active Quests Limit
            </label>
            <input 
              type="number"
              min={1}
              required
              value={maxActive}
              onChange={(e) => setMaxActive(e.target.value)}
              className="w-full bg-cyber-bg border border-cyber-border text-cyber-text-bright rounded px-3 py-2 text-xs focus:border-cyber-mint focus:outline-none font-tech"
            />
            <p className="text-[10px] text-cyber-text-dim leading-relaxed">
              Blocks students from joining new challenges if their active locked stakes count equals or exceeds this cap.
            </p>
          </div>

          {/* Cap 2: Max Stake Amount */}
          <div className="p-4 rounded-lg bg-cyber-card/30 border border-cyber-border space-y-2">
            <label className="text-[11px] font-tech text-cyber-mint uppercase tracking-wider block font-bold">
              Max Stake Cost Allowed ($ STK)
            </label>
            <input 
              type="number"
              min={1}
              required
              value={maxStake}
              onChange={(e) => setMaxStake(e.target.value)}
              className="w-full bg-cyber-bg border border-cyber-border text-cyber-text-bright rounded px-3 py-2 text-xs focus:border-cyber-mint focus:outline-none font-tech"
            />
            <p className="text-[10px] text-cyber-text-dim leading-relaxed">
              Blocks students from joining any challenge whose stake requirement exceeds this value. Enforced during Join.
            </p>
          </div>

          {/* Cap 3: Min Baseline Attendance */}
          <div className="p-4 rounded-lg bg-cyber-card/30 border border-cyber-border space-y-2">
            <label className="text-[11px] font-tech text-cyber-amber uppercase tracking-wider block font-bold">
              Min Attendance Gate Required (%)
            </label>
            <input 
              type="number"
              min={1}
              max={100}
              required
              value={minAttendance}
              onChange={(e) => setMinAttendance(e.target.value)}
              className="w-full bg-cyber-bg border border-cyber-border text-cyber-text-bright rounded px-3 py-2 text-xs focus:border-cyber-mint focus:outline-none font-tech"
            />
            <p className="text-[10px] text-cyber-text-dim leading-relaxed">
              Disallows ANY perk redemption in the marketplace if the student's baseline attendance falls below this threshold.
            </p>
          </div>

          {/* Cap 4: Max Attendance Boost */}
          <div className="p-4 rounded-lg bg-cyber-card/30 border border-cyber-border space-y-2">
            <label className="text-[11px] font-tech text-cyber-amber uppercase tracking-wider block font-bold">
              Max Attendance Boost Cap (%)
            </label>
            <input 
              type="number"
              min={1}
              required
              value={maxBoost}
              onChange={(e) => setMaxBoost(e.target.value)}
              className="w-full bg-cyber-bg border border-cyber-border text-cyber-text-bright rounded px-3 py-2 text-xs focus:border-cyber-mint focus:outline-none font-tech"
            />
            <p className="text-[10px] text-cyber-text-dim leading-relaxed">
              Capping cumulative attendance perk redemptions per student per semester. Prevents grading/attendance manipulation.
            </p>
          </div>

        </div>

        {/* Action Row */}
        <div className="flex items-center gap-4 pt-4 border-t border-cyber-border/40">
          <button 
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 border border-cyber-mint bg-cyber-mint/10 hover:bg-cyber-mint/20 text-cyber-mint rounded font-tech text-xs font-bold uppercase tracking-wider transition-all duration-200 shadow-[0_0_15px_rgba(0,255,102,0.1)] cursor-pointer"
          >
            {saving ? 'Syncing Rules...' : 'Apply Rules Configuration'}
          </button>
          
          {savedSuccess && (
            <div className="flex items-center gap-1.5 text-xs text-cyber-mint font-tech">
              <CheckCircle className="w-4 h-4" />
              <span>RULES_SUCCESSFULLY_APPLIED_AND_ENFORCED</span>
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
