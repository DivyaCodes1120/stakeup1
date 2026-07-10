import React from 'react';
import { Cpu, QrCode, UserCheck, AlertTriangle } from 'lucide-react';

export default function QuestFeed({ 
  challenges, 
  joinedChallengeIds, 
  availableBalance, 
  onSelectChallenge,
  systemConfig 
}) {
  
  // Filter out challenges that are already joined (active)
  const openChallenges = challenges.filter(c => !joinedChallengeIds.includes(c.id));

  const activeStakesCount = joinedChallengeIds.length;
  const isAtActiveLimit = systemConfig ? activeStakesCount >= systemConfig.maxActiveChallengesPerStudent : false;

  const getCategoryConfig = (category) => {
    switch (category) {
      case 'coding':
        return {
          label: 'CODING_API',
          badgeClass: 'text-cyan-400 border-cyan-400/30 bg-cyan-400/5'
        };
      case 'attendance':
        return {
          label: 'ATTENDANCE',
          badgeClass: 'text-fuchsia-400 border-fuchsia-400/30 bg-fuchsia-400/5'
        };
      case 'event':
        return {
          label: 'EVENT_QR',
          badgeClass: 'text-cyber-mint border-cyber-mint/30 bg-cyber-mint/5'
        };
      default:
        return {
          label: 'CUSTOM_QUEST',
          badgeClass: 'text-slate-400 border-slate-400/30 bg-slate-400/5'
        };
    }
  };

  const getVerificationIcon = (type) => {
    switch (type) {
      case 'api':
        return <Cpu className="w-3.5 h-3.5" title="API Automation Verify" />;
      case 'qr':
        return <QrCode className="w-3.5 h-3.5" title="QR Scanner Verify" />;
      default:
        return <UserCheck className="w-3.5 h-3.5" title="Manual Faculty Verify" />;
    }
  };

  const getDeadlineText = (deadlineStr) => {
    const deadline = new Date(deadlineStr);
    const now = new Date();
    const diffTime = deadline - now;
    if (diffTime <= 0) return 'EXPIRED';
    
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    if (diffDays > 1) return `${diffDays} DAYS LEFT`;
    
    const diffHours = Math.ceil(diffTime / (1000 * 60 * 60));
    return `${diffHours} HOURS LEFT`;
  };

  return (
    <div className="tactile-panel border-cyber-border rounded-xl p-6 bg-cyber-panel/40 flex flex-col">
      {/* Feed Title */}
      <div className="flex items-center justify-between pb-4 border-b border-cyber-border/40 mb-4">
        <h3 className="text-sm font-tech text-cyber-text-bright tracking-wider uppercase flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-cyber-mint animate-pulse" />
          AVAILABLE_QUESTS_FEED
        </h3>
        <span className="text-[10px] font-tech text-cyber-text-dim">
          LOADED_QUESTS: {openChallenges.length}
        </span>
      </div>

      {/* Quests Container */}
      {openChallenges.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-12 text-center border border-cyber-border/30 rounded-lg grid-mesh">
          <p className="text-xs font-tech text-cyber-text-dim uppercase tracking-widest">
            ALL QUESTS ACTIVATED OR COMPLETED
          </p>
        </div>
      ) : (
        <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
          {openChallenges.map((challenge) => {
            const cat = getCategoryConfig(challenge.category);
            
            // Check enforcements
            const hasEnoughBalance = availableBalance >= challenge.stakeRequired;
            const isOverStakeLimit = systemConfig ? challenge.stakeRequired > systemConfig.maxStakeAmountPerChallenge : false;
            
            const canJoin = hasEnoughBalance && !isAtActiveLimit && !isOverStakeLimit;
            
            return (
              <div 
                key={challenge.id}
                className="tactile-panel border-cyber-border/80 hover:border-cyber-border rounded-lg p-5 bg-cyber-card/40 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all duration-200 group"
              >
                {/* Challenge Details */}
                <div className="space-y-2 flex-1 text-left w-full">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`text-[9px] font-tech px-2 py-0.5 rounded border tracking-wider ${cat.badgeClass}`}>
                      {cat.label}
                    </span>
                    <span className="text-[9px] font-tech text-cyber-text-dim bg-cyber-panel border border-cyber-border/40 px-2 py-0.5 rounded uppercase flex items-center gap-1">
                      {getVerificationIcon(challenge.verificationType)}
                      {challenge.verificationType.toUpperCase()}
                    </span>
                    <span className="text-[9px] font-tech text-rose-400 bg-rose-950/20 border border-rose-900/40 px-2 py-0.5 rounded">
                      {getDeadlineText(challenge.deadline)}
                    </span>
                  </div>

                  <h4 className="text-base font-bold text-cyber-text-bright tracking-tight group-hover:text-cyber-mint transition-colors">
                    {challenge.title}
                  </h4>
                  
                  <p className="text-xs text-cyber-text-dim leading-relaxed max-w-xl">
                    {challenge.description}
                  </p>
                </div>

                {/* Staking Action Area */}
                <div className="flex flex-row md:flex-col items-center md:items-end justify-between md:justify-center border-t md:border-t-0 border-cyber-border/20 pt-3 md:pt-0 gap-3 shrink-0 w-full md:w-auto">
                  <div className="text-left md:text-right space-y-1">
                    <div className="flex items-center gap-1.5 justify-end">
                      <span className="text-xs text-cyber-text-dim uppercase">STAKE:</span>
                      <span className="text-sm font-display text-cyber-mint tracking-wider">${challenge.stakeRequired} STK</span>
                    </div>
                    <div className="flex items-center gap-1.5 justify-end">
                      <span className="text-xs text-cyber-text-dim uppercase">REWARD:</span>
                      <span className="text-sm font-display text-cyber-amber tracking-wider">+{challenge.rewardCreditsOnSuccess} CRD</span>
                    </div>
                  </div>

                  {/* Guarded Button */}
                  <div className="space-y-1 text-right w-full md:w-auto">
                    <button 
                      onClick={() => onSelectChallenge(challenge)}
                      disabled={!canJoin}
                      className={`w-full md:w-auto px-4 py-2 border font-tech text-xs font-bold rounded uppercase tracking-wider transition-all duration-200 cursor-pointer ${
                        canJoin 
                          ? 'border-cyber-mint hover:bg-cyber-mint/10 text-cyber-mint hover:shadow-[0_0_15px_rgba(0,255,102,0.1)]' 
                          : 'border-cyber-border text-cyber-text-dim bg-cyber-panel/40 cursor-not-allowed'
                      }`}
                    >
                      Stake & Join
                    </button>
                    {!hasEnoughBalance && (
                      <div className="flex items-center gap-1 text-[9px] text-rose-400 justify-end mt-1">
                        <AlertTriangle className="w-3 h-3" />
                        <span>INSUFFICIENT BALANCE</span>
                      </div>
                    )}
                    {hasEnoughBalance && isAtActiveLimit && (
                      <div className="flex items-center gap-1 text-[9px] text-cyber-amber justify-end mt-1" title={`Max ${systemConfig.maxActiveChallengesPerStudent} active stakes limit active`}>
                        <AlertTriangle className="w-3 h-3" />
                        <span>ACTIVE LIMIT ({systemConfig.maxActiveChallengesPerStudent})</span>
                      </div>
                    )}
                    {hasEnoughBalance && !isAtActiveLimit && isOverStakeLimit && (
                      <div className="flex items-center gap-1 text-[9px] text-rose-400 justify-end mt-1" title={`Stake exceeds maximum cap of $${systemConfig.maxStakeAmountPerChallenge} STK`}>
                        <AlertTriangle className="w-3 h-3" />
                        <span>EXCEEDS STAKE CAP (${systemConfig.maxStakeAmountPerChallenge})</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
