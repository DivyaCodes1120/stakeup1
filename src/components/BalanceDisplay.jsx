import React, { useEffect, useRef, useState } from 'react';
import { Coins, Flame, Star, TrendingUp, Lock } from 'lucide-react';

const useCountUp = (targetValue) => {
  const [value, setValue] = useState(targetValue);
  
  useEffect(() => {
    let start = value;
    const end = targetValue;
    if (start === end) return;
    
    const duration = 800; // 0.8 seconds count up duration
    const startTime = performance.now();
    
    let animationFrameId;
    
    const updateCount = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Easing out quadratic curve
      const easeProgress = progress * (2 - progress);
      const currentVal = Math.round(start + (end - start) * easeProgress);
      
      setValue(currentVal);
      
      if (progress < 1) {
        animationFrameId = requestAnimationFrame(updateCount);
      }
    };
    
    animationFrameId = requestAnimationFrame(updateCount);
    
    return () => cancelAnimationFrame(animationFrameId);
  }, [targetValue]);
  
  return value;
};

export default function BalanceDisplay({ mockMoney, rewardCredits, lockedMockMoney = 0, creditTransactions = [] }) {
  const [animateMint, setAnimateMint] = useState(false);
  const [animateAmber, setAnimateAmber] = useState(false);

  const prevMockMoney = useRef(mockMoney);
  const prevRewardCredits = useRef(rewardCredits);

  // Smooth count up transitions
  const animatedMockMoney = useCountUp(mockMoney);
  const animatedRewardCredits = useCountUp(rewardCredits);
  const animatedLockedMoney = useCountUp(lockedMockMoney);

  useEffect(() => {
    if (mockMoney !== prevMockMoney.current) {
      setAnimateMint(true);
      prevMockMoney.current = mockMoney;
    }
  }, [mockMoney]);

  useEffect(() => {
    if (rewardCredits !== prevRewardCredits.current) {
      setAnimateAmber(true);
      prevRewardCredits.current = rewardCredits;
    }
  }, [rewardCredits]);

  // Compute 7-day sparkline coordinates
  const getSparklinePoints = () => {
    const dailyChanges = [];
    const now = new Date();

    for (let i = 6; i >= 0; i--) {
      const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const dateStr = date.toISOString().slice(0, 10);
      
      const dayTxs = creditTransactions.filter(t => {
        const tDateStr = new Date(t.timestamp).toISOString().slice(0, 10);
        return tDateStr === dateStr && (t.type === 'credit_earned' || t.type === 'credit_spent');
      });

      let netChange = 0;
      dayTxs.forEach(t => {
        if (t.type === 'credit_earned') netChange += t.amount;
        else if (t.type === 'credit_spent') netChange -= t.amount;
      });
      dailyChanges.push(netChange);
    }

    const maxVal = Math.max(...dailyChanges);
    const minVal = Math.min(...dailyChanges);
    const range = maxVal - minVal;

    const points = [];
    dailyChanges.forEach((val, idx) => {
      const x = idx * 10;
      let y = 10; // Center if flat
      if (range > 0) {
        y = 18 - ((val - minVal) / range) * 16;
      }
      points.push(`${x},${y}`);
    });

    return points.join(' ');
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
      {/* MOCK MONEY PANEL - Electric Mint Green */}
      <div 
        onAnimationEnd={() => setAnimateMint(false)}
        className={`tactile-panel border-cyber-border rounded-xl p-6 bg-gradient-to-br from-cyber-panel to-cyber-panel/60 shadow-xl overflow-hidden group transition-all duration-300 ${
          animateMint ? 'animate-balance-mint glow-mint border-cyber-mint' : 'hover:border-cyber-mint/50'
        }`}
      >
        {/* Top bar tech decorations */}
        <div className="flex justify-between items-center mb-4">
          <span className="text-[10px] font-tech text-cyber-mint tracking-wider bg-cyber-mint/10 border border-cyber-mint/20 px-2 py-0.5 rounded uppercase">
            STAKING ENGINE CURRENCY
          </span>
          <div className="flex gap-1">
            <div className="w-1.5 h-3 bg-cyber-mint rounded-sm animate-pulse" />
            <div className="w-1.5 h-3 bg-cyber-mint/60 rounded-sm" />
            <div className="w-1.5 h-3 bg-cyber-mint/20 rounded-sm" />
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-wider text-cyber-text-dim">Available Mock Money</p>
            <div className="flex items-baseline gap-2">
              <span className="text-5xl font-display text-cyber-mint tracking-wide select-none">
                ${animatedMockMoney.toLocaleString()}
              </span>
              <span className="text-xs font-tech text-cyber-mint/70 uppercase">STK</span>
            </div>
            
            {/* Locked Vault Balance Banner */}
            {lockedMockMoney > 0 && (
              <div className="mt-2 inline-flex items-center gap-1.5 bg-cyber-amber/10 border border-cyber-amber/30 text-cyber-amber text-[10px] font-tech px-2 py-1 rounded animate-pulse">
                <Lock className="w-3 h-3 text-cyber-amber" />
                ${animatedLockedMoney.toLocaleString()} STK LOCKED IN VAULT
              </div>
            )}
          </div>
          
          {/* Cybernetic Coin Indicator */}
          <div className="relative p-4 rounded-xl bg-cyber-mint/10 border border-cyber-mint/30 shadow-[0_0_15px_rgba(0,255,102,0.1)] group-hover:scale-110 transition-transform duration-300">
            <Coins className="w-8 h-8 text-cyber-mint" />
          </div>
        </div>

        {/* Info row */}
        <div className="mt-6 pt-4 border-t border-cyber-border/40 flex items-center justify-between text-xs text-cyber-text-dim">
          <span className="flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-cyber-mint" />
            Used to stake on active challenges
          </span>
          <span className="font-tech text-cyber-mint/80">PWR_LEVEL: 100%</span>
        </div>
      </div>

      {/* REWARD CREDITS PANEL - Cyber Amber Gold */}
      <div 
        onAnimationEnd={() => setAnimateAmber(false)}
        className={`tactile-panel border-cyber-border rounded-xl p-6 bg-gradient-to-br from-cyber-panel to-cyber-panel/60 shadow-xl overflow-hidden group transition-all duration-300 ${
          animateAmber ? 'animate-balance-amber glow-amber border-cyber-amber' : 'hover:border-cyber-amber/50'
        }`}
      >
        {/* Top bar tech decorations */}
        <div className="flex justify-between items-center mb-4">
          <span className="text-[10px] font-tech text-cyber-amber tracking-wider bg-cyber-amber/10 border border-cyber-amber/20 px-2 py-0.5 rounded uppercase">
            PREMIUM VAULT BALANCE
          </span>
          <div className="flex gap-1">
            <div className="w-1.5 h-3 bg-cyber-amber rounded-sm animate-pulse" />
            <div className="w-1.5 h-3 bg-cyber-amber/60 rounded-sm" />
            <div className="w-1.5 h-3 bg-cyber-amber/20 rounded-sm" />
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-wider text-cyber-text-dim">Reward Credits Balance</p>
            <div className="flex items-center gap-2">
              <span className="text-5xl font-display text-cyber-amber tracking-wide select-none">
                {animatedRewardCredits.toLocaleString()}
              </span>
              <span className="text-xs font-tech text-cyber-amber/70 uppercase">CRD</span>
              
              {/* Credits Sparkline */}
              <svg className="w-16 h-6 border border-cyber-border/30 rounded bg-cyber-card/30 p-0.5" viewBox="0 0 60 20">
                <polyline
                  fill="none"
                  stroke="#FFB800"
                  strokeWidth="2"
                  points={getSparklinePoints()}
                />
              </svg>
            </div>
          </div>
          
          {/* Cybernetic Star/Gem Indicator */}
          <div className="relative p-4 rounded-xl bg-cyber-amber/10 border border-cyber-amber/30 shadow-[0_0_15px_rgba(255,184,0,0.1)] group-hover:scale-110 transition-transform duration-300">
            <Star className="w-8 h-8 text-cyber-amber" />
          </div>
        </div>

        {/* Info row */}
        <div className="mt-6 pt-4 border-t border-cyber-border/40 flex items-center justify-between text-xs text-cyber-text-dim">
          <span className="flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-cyber-amber" />
            Redeemable in the Rewards Store
          </span>
          <span className="font-tech text-cyber-amber/80">REDEEMABLE</span>
        </div>
      </div>
    </div>
  );
}
