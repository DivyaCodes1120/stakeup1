import React from 'react';
import { ShieldCheck, BarChart2, Star, Coins, Lock, TrendingUp, Users } from 'lucide-react';

export default function AdminAnalytics({ student, stakes, challenges, transactions }) {
  
  // 1. Calculate general stats
  const activeChallengesCount = stakes.filter(s => s.status === 'locked').length;
  const lockedFundsTotal = stakes.filter(s => s.status === 'locked').reduce((sum, s) => sum + s.amountStaked, 0);
  
  const completedCount = stakes.filter(s => s.status === 'returned').length;
  const failedCount = stakes.filter(s => s.status === 'forfeited').length;
  const totalResolved = completedCount + failedCount;
  const completionRate = totalResolved > 0 ? Math.round((completedCount / totalResolved) * 100) : 100;

  // Credits issued: sum of credits earned
  const creditsIssued = transactions.filter(t => t.type === 'credit_earned').reduce((sum, t) => sum + t.amount, 0);
  // Credits spent: sum of credits spent
  const creditsSpent = transactions.filter(t => t.type === 'credit_spent').reduce((sum, t) => sum + t.amount, 0);

  // 2. Generate 7-day completion chart data
  const getLast7Days = () => {
    const dates = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      dates.push(d);
    }
    return dates;
  };

  const last7Days = getLast7Days();
  const dailyCompletions = last7Days.map(date => {
    const dateStr = date.toDateString();
    // Count transactions of type 'return' (which implies a challenge success resolution) on this day
    const count = transactions.filter(t => {
      if (t.type !== 'return') return false;
      const txDate = new Date(t.timestamp);
      return txDate.toDateString() === dateStr;
    }).length;
    
    return {
      label: date.toLocaleDateString('en-US', { weekday: 'short' }),
      count
    };
  });

  // SVG Chart calculation parameters
  const chartWidth = 500;
  const chartHeight = 150;
  const paddingX = 40;
  const paddingY = 20;

  const maxVal = Math.max(...dailyCompletions.map(d => d.count), 2); // Default max Y value of at least 2 for layout
  
  const points = dailyCompletions.map((d, index) => {
    const x = paddingX + (index * (chartWidth - paddingX * 2)) / (dailyCompletions.length - 1);
    const y = chartHeight - paddingY - (d.count * (chartHeight - paddingY * 2)) / maxVal;
    return { x, y, ...d };
  });

  // Build SVG path
  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

  return (
    <div className="space-y-8 text-left">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Active stakes */}
        <div className="tactile-panel border-cyber-border rounded-lg p-4 bg-cyber-card/20">
          <p className="text-[10px] font-tech text-cyber-text-dim uppercase tracking-wider">Active Challenges</p>
          <div className="flex justify-between items-end mt-2">
            <span className="text-3xl font-display text-cyber-mint">{activeChallengesCount}</span>
            <div className="p-1.5 bg-cyber-mint/10 border border-cyber-mint/20 rounded text-cyber-mint">
              <Users className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* Completion rate */}
        <div className="tactile-panel border-cyber-border rounded-lg p-4 bg-cyber-card/20">
          <p className="text-[10px] font-tech text-cyber-text-dim uppercase tracking-wider">Success Rate</p>
          <div className="flex justify-between items-end mt-2">
            <span className="text-3xl font-display text-cyan-400">{completionRate}%</span>
            <div className="p-1.5 bg-cyan-500/10 border border-cyan-400/20 rounded text-cyan-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* Total locked money */}
        <div className="tactile-panel border-cyber-border rounded-lg p-4 bg-cyber-card/20">
          <p className="text-[10px] font-tech text-cyber-text-dim uppercase tracking-wider">Locked Vault Funds</p>
          <div className="flex justify-between items-end mt-2">
            <span className="text-3xl font-display text-cyber-amber">${lockedFundsTotal} STK</span>
            <div className="p-1.5 bg-cyber-amber/10 border border-cyber-amber/20 rounded text-cyber-amber">
              <Lock className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* Credits Issued vs Redeemed */}
        <div className="tactile-panel border-cyber-border rounded-lg p-4 bg-cyber-card/20">
          <p className="text-[10px] font-tech text-cyber-text-dim uppercase tracking-wider">Credits Flow (Issued/Spent)</p>
          <div className="flex justify-between items-end mt-2">
            <div>
              <span className="text-xl font-display text-cyber-mint">{creditsIssued}</span>
              <span className="text-xs font-tech text-cyber-text-dim mx-1">/</span>
              <span className="text-xl font-display text-cyber-amber">{creditsSpent}</span>
            </div>
            <div className="p-1.5 bg-cyber-amber/10 border border-cyber-amber/20 rounded text-cyber-amber">
              <Star className="w-4 h-4" />
            </div>
          </div>
        </div>

      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* SVG completions chart */}
        <div className="lg:col-span-2 tactile-panel border-cyber-border rounded-xl p-6 bg-cyber-panel/40 flex flex-col justify-between min-h-[250px]">
          <div>
            <h3 className="text-sm font-tech text-cyber-text-bright tracking-wider uppercase border-b border-cyber-border/40 pb-3 mb-4 flex items-center gap-2">
              <BarChart2 className="w-4 h-4 text-cyber-mint animate-pulse" />
              CHALLENGE_COMPLETIONS_7D
            </h3>
            <p className="text-[11px] text-cyber-text-dim mb-4 leading-relaxed">
              System-wide challenge validations completed over the last week.
            </p>
          </div>

          {/* SVG Vector Chart */}
          <div className="w-full overflow-hidden">
            <svg 
              viewBox={`0 0 ${chartWidth} ${chartHeight}`} 
              className="w-full h-auto select-none"
            >
              {/* Grid Lines */}
              <line x1={paddingX} y1={paddingY} x2={chartWidth - paddingX} y2={paddingY} stroke="#3F446F" strokeWidth="1" strokeDasharray="3 3" opacity="0.3" />
              <line x1={paddingX} y1={chartHeight / 2} x2={chartWidth - paddingX} y2={chartHeight / 2} stroke="#3F446F" strokeWidth="1" strokeDasharray="3 3" opacity="0.3" />
              <line x1={paddingX} y1={chartHeight - paddingY} x2={chartWidth - paddingX} y2={chartHeight - paddingY} stroke="#3F446F" strokeWidth="1" opacity="0.6" />

              {/* Data Line */}
              {points.length > 1 && (
                <path 
                  d={linePath} 
                  fill="none" 
                  stroke="#00FF66" 
                  strokeWidth="3" 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                  className="drop-shadow-[0_0_8px_rgba(0,255,102,0.4)]"
                />
              )}

              {/* Points & Tooltips */}
              {points.map((p, i) => (
                <g key={i} className="group cursor-pointer">
                  {/* Point Glow */}
                  <circle cx={p.x} cy={p.y} r="6" fill="#00FF66" opacity="0.2" className="hover:opacity-40 transition-opacity" />
                  {/* Actual Point */}
                  <circle cx={p.x} cy={p.y} r="4" fill="#12131C" stroke="#00FF66" strokeWidth="2" />
                  
                  {/* Count Text overlay */}
                  <text 
                    x={p.x} 
                    y={p.y - 10} 
                    fill="#F0F2FA" 
                    fontSize="9" 
                    fontFamily="Courier New" 
                    textAnchor="middle"
                    className="opacity-0 group-hover:opacity-100 transition-opacity font-bold bg-cyber-bg"
                  >
                    {p.count}
                  </text>

                  {/* X Axis Labels */}
                  <text 
                    x={p.x} 
                    y={chartHeight - 4} 
                    fill="#8B8FA3" 
                    fontSize="9" 
                    fontFamily="Courier New" 
                    textAnchor="middle"
                  >
                    {p.label}
                  </text>
                </g>
              ))}

              {/* Y Axis Label */}
              <text 
                x={10} 
                y={chartHeight / 2} 
                fill="#8B8FA3" 
                fontSize="8" 
                fontFamily="Courier New" 
                writingMode="tb" 
                textAnchor="middle"
                transform={`rotate(-90 10 ${chartHeight / 2})`}
              >
                COMPLETIONS
              </text>
            </svg>
          </div>
        </div>

        {/* Leaderboard panel */}
        <div className="tactile-panel border-cyber-border rounded-xl p-6 bg-cyber-panel/40 flex flex-col justify-between min-h-[250px]">
          <div>
            <h3 className="text-sm font-tech text-cyber-amber tracking-wider uppercase border-b border-cyber-border/40 pb-3 mb-4 flex items-center gap-2">
              <Star className="w-4 h-4 text-cyber-amber animate-pulse" />
              TOP_STAKERS_LEADERBOARD
            </h3>
            <p className="text-[11px] text-cyber-text-dim mb-4 leading-relaxed">
              Top performing residents ranked by completions and credits.
            </p>

            {/* Leaderboard entries */}
            <div className="space-y-3">
              {/* Rank 1: Alex Mercer (Demo student, dynamically computed values!) */}
              <div className="flex items-center justify-between p-2 rounded border border-cyber-mint/20 bg-cyber-mint/5">
                <div className="flex items-center gap-2.5 text-left">
                  <span className="font-tech text-cyber-mint font-bold text-xs">#01</span>
                  <img 
                    src={student.avatar} 
                    alt={student.name} 
                    className="w-7 h-7 rounded bg-cyber-bg border border-cyber-border"
                  />
                  <div>
                    <p className="text-xs font-bold text-cyber-text-bright">{student.name} (You)</p>
                    <p className="text-[9px] font-tech text-cyber-text-dim">COMPLETED: {completedCount}</p>
                  </div>
                </div>
                <span className="font-display text-cyber-mint text-xs">{(transactions.filter(t => t.type === 'credit_earned').reduce((sum, t) => sum + t.amount, 0))} CRD</span>
              </div>

              {/* Rank 2: Sarah Connor */}
              <div className="flex items-center justify-between p-2 rounded border border-cyber-border bg-cyber-card/30">
                <div className="flex items-center gap-2.5 text-left">
                  <span className="font-tech text-cyber-text-dim font-bold text-xs">#02</span>
                  <img 
                    src="https://api.dicebear.com/7.x/pixel-art/svg?seed=Sarah" 
                    alt="Sarah Connor" 
                    className="w-7 h-7 rounded bg-cyber-bg border border-cyber-border"
                  />
                  <div>
                    <p className="text-xs font-bold text-cyber-text-bright">Sarah Connor</p>
                    <p className="text-[9px] font-tech text-cyber-text-dim">COMPLETED: 4</p>
                  </div>
                </div>
                <span className="font-display text-cyber-text-bright text-xs">120 CRD</span>
              </div>

              {/* Rank 3: James Smith */}
              <div className="flex items-center justify-between p-2 rounded border border-cyber-border bg-cyber-card/30">
                <div className="flex items-center gap-2.5 text-left">
                  <span className="font-tech text-cyber-text-dim font-bold text-xs">#03</span>
                  <img 
                    src="https://api.dicebear.com/7.x/pixel-art/svg?seed=James" 
                    alt="James Smith" 
                    className="w-7 h-7 rounded bg-cyber-bg border border-cyber-border"
                  />
                  <div>
                    <p className="text-xs font-bold text-cyber-text-bright">James Smith</p>
                    <p className="text-[9px] font-tech text-cyber-text-dim">COMPLETED: 3</p>
                  </div>
                </div>
                <span className="font-display text-cyber-text-bright text-xs">90 CRD</span>
              </div>

            </div>
          </div>

          <div className="text-[10px] font-tech text-cyber-text-dim text-center border-t border-cyber-border/40 pt-3 mt-4">
            RANKINGS UPDATES GENERATED HOURLY
          </div>
        </div>
      </div>
    </div>
  );
}
