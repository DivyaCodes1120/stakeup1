import React, { useEffect, useState } from 'react';
import { Flame, CheckCircle, TrendingUp, Calendar, Info } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip } from 'recharts';

export default function ProgressDashboard({ student, activeQuests, dailyProgress }) {
  const [pulse, setPulse] = useState(false);

  // Trigger streak pulse animation when currentStreak changes
  useEffect(() => {
    if (student?.currentStreak > 0) {
      setPulse(true);
      const timer = setTimeout(() => setPulse(false), 800);
      return () => clearTimeout(timer);
    }
  }, [student?.currentStreak]);

  // 1. STAKE TIER & COLOR GRADIENT
  // Seed: stake < 500
  // Grower: 500-2000
  // Vault: > 2000
  const getTier = (stake) => {
    if (stake < 500) return 'Seed';
    if (stake <= 2000) return 'Grower';
    return 'Vault';
  };

  // Find user's highest stake among active challenges to determine their active tier
  const maxActiveStake = activeQuests.length > 0 
    ? Math.max(...activeQuests.map(q => q.stakeAmount || 0)) 
    : 0;
  
  const activeTier = getTier(maxActiveStake);

  // Get color gradient configs for Streak Flame Meter based on tier
  const getTierStyles = (tier) => {
    switch (tier) {
      case 'Vault':
        return {
          gradientId: 'vaultGrad',
          stop1: '#A855F7', // Purple
          stop2: '#EC4899', // Fuchsia
          glowClass: 'shadow-[0_0_20px_rgba(236,72,153,0.35)] border-pink-500/50',
          textClass: 'text-pink-400',
          glowStyle: 'drop-shadow(0 0 8px rgba(236,72,153,0.6))'
        };
      case 'Grower':
        return {
          gradientId: 'growerGrad',
          stop1: '#FFB800', // Amber
          stop2: '#FF7A00', // Orange
          glowClass: 'shadow-[0_0_20px_rgba(255,184,0,0.35)] border-cyber-amber/50',
          textClass: 'text-cyber-amber',
          glowStyle: 'drop-shadow(0 0 8px rgba(255,184,0,0.6))'
        };
      default: // Seed
        return {
          gradientId: 'seedGrad',
          stop1: '#00FF66', // Mint
          stop2: '#06B6D4', // Cyan
          glowClass: 'shadow-[0_0_20px_rgba(0,255,102,0.35)] border-cyber-mint/50',
          textClass: 'text-cyber-mint',
          glowStyle: 'drop-shadow(0 0 8px rgba(0,255,102,0.6))'
        };
    }
  };

  const tierStyles = getTierStyles(activeTier);

  // Streak progress against next milestone (7, 14, or 30 days)
  const streak = student?.currentStreak || 0;
  let milestone = 7;
  if (streak >= 14) milestone = 30;
  else if (streak >= 7) milestone = 14;

  const percentage = Math.min((streak / milestone) * 100, 100);
  const radius = 40;
  const strokeWidth = 8;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  // 2. DAILY PROGRESS HEATMAP CONFIGS
  const today = new Date();
  const heatmapData = [];

  // Generate 28 cells (last 4 weeks)
  for (let i = 27; i >= 0; i--) {
    const date = new Date(today.getTime() - i * 24 * 60 * 60 * 1000);
    const dateStr = date.toISOString().slice(0, 10);
    
    // Find matching dailyProgress row
    const progressRow = dailyProgress.find(p => p.date === dateStr);
    
    let state = 'empty';
    if (progressRow) {
      if (progressRow.streakFreezeUsed) state = 'frozen';
      else if (progressRow.completed) state = 'completed';
      else state = 'missed';
    }

    heatmapData.push({
      dateStr,
      day: date.getDate(),
      month: date.toLocaleString('en-US', { month: 'short' }),
      state
    });
  }

  // Heatmap helper styles
  const getHeatmapColor = (state) => {
    switch (state) {
      case 'completed': return 'bg-cyber-mint border-cyber-mint/40';
      case 'frozen': return 'bg-cyber-amber border-cyber-amber/40';
      case 'missed': return 'bg-rose-500/30 border-rose-500/50';
      default: return 'bg-cyber-card/40 border-cyber-border/40';
    }
  };

  // 3. CONSISTENCY TREND CALCULATION (Last 14 Days)
  const chartData = [];
  for (let i = 13; i >= 0; i--) {
    const date = new Date(today.getTime() - i * 24 * 60 * 60 * 1000);
    const dateStr = date.toISOString().slice(0, 10);

    // Compute 7-day consistency up to this date
    let successfulDays = 0;
    for (let j = 6; j >= 0; j--) {
      const windowDate = new Date(date.getTime() - j * 24 * 60 * 60 * 1000);
      const windowDateStr = windowDate.toISOString().slice(0, 10);
      const row = dailyProgress.find(p => p.date === windowDateStr);
      if (row && (row.completed || row.streakFreezeUsed)) {
        successfulDays++;
      }
    }

    const score = Math.round((successfulDays / 7) * 100);
    chartData.push({
      dayLabel: date.toLocaleString('en-US', { month: 'short', day: 'numeric' }),
      score
    });
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 w-full">
      {/* STREAK FLAME METER */}
      <div className={`tactile-panel rounded-xl p-6 bg-cyber-panel/85 flex flex-col justify-between items-center text-center overflow-hidden transition-all duration-300 ${pulse ? 'scale-105 duration-200' : ''} ${tierStyles.glowClass}`}>
        <div className="flex items-center justify-between w-full pb-3 border-b border-cyber-border/30 mb-4 text-left">
          <span className="text-[10px] font-tech text-cyber-text-bright tracking-wider uppercase flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-cyber-amber animate-pulse" />
            STREAK_FLAME_METER
          </span>
          <span className="text-[9px] font-tech text-cyber-text-dim px-2 py-0.5 border border-cyber-border rounded bg-cyber-card/40">
            TIER: {activeTier.toUpperCase()}
          </span>
        </div>

        <div className="relative w-36 h-36 flex items-center justify-center my-2">
          {/* SVG Progress Circle Ring */}
          <svg className="w-full h-full transform -rotate-90">
            <defs>
              <linearGradient id={tierStyles.gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={tierStyles.stop1} />
                <stop offset="100%" stopColor={tierStyles.stop2} />
              </linearGradient>
            </defs>
            {/* Background ring */}
            <circle
              cx="72"
              cy="72"
              r={radius}
              stroke="#1F2136"
              strokeWidth={strokeWidth}
              fill="transparent"
            />
            {/* Foreground progress ring */}
            <circle
              cx="72"
              cy="72"
              r={radius}
              stroke={`url(#${tierStyles.gradientId})`}
              strokeWidth={strokeWidth}
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              fill="transparent"
              style={{
                transition: 'stroke-dashoffset 400ms ease-out',
                filter: tierStyles.glowStyle
              }}
            />
          </svg>

          {/* Central Flame Indicator */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none mt-1">
            <Flame 
              className={`w-10 h-10 ${pulse ? 'animate-bounce' : 'animate-pulse'}`}
              style={{
                color: tierStyles.stop1,
                filter: tierStyles.glowStyle
              }}
            />
            <span className="text-xl font-display text-cyber-text-bright mt-0.5 tracking-widest">{streak}d</span>
            <span className="text-[8px] font-tech text-cyber-text-dim uppercase tracking-wider">Streak</span>
          </div>
        </div>

        <div className="mt-4 w-full">
          <div className="flex justify-between text-[10px] font-tech text-cyber-text-dim mb-1">
            <span>MILESTONE PROGRESS: {Math.round(percentage)}%</span>
            <span>NEXT: {milestone} DAYS</span>
          </div>
          <div className="w-full bg-cyber-card rounded-full h-2 overflow-hidden border border-cyber-border/40">
            <div 
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${percentage}%`,
                background: `linear-gradient(90deg, ${tierStyles.stop1}, ${tierStyles.stop2})`
              }}
            />
          </div>
        </div>
      </div>

      {/* CONSISTENCY SCORE TREND LINE CHART */}
      <div className="tactile-panel border-cyber-border rounded-xl p-6 bg-cyber-panel/85 flex flex-col justify-between lg:col-span-2">
        <div className="flex items-center justify-between pb-3 border-b border-cyber-border/30 mb-4 text-left">
          <span className="text-[10px] font-tech text-cyber-text-bright tracking-wider uppercase flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-cyber-mint" />
            CONSISTENCY_SCORE_TREND (7D_RUNNING)
          </span>
          <div className="flex gap-2">
            <div className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-cyber-mint" />
              <span className="text-[9px] font-tech text-cyber-text-dim">STABLE</span>
            </div>
          </div>
        </div>

        {/* Recharts responsive container */}
        <div className="flex-1 w-full min-h-[140px] text-xs">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
              <XAxis 
                dataKey="dayLabel" 
                stroke="#8B8FA3" 
                fontSize={8} 
                fontFamily="Courier New"
                tickLine={false} 
                axisLine={false} 
              />
              <YAxis 
                domain={[0, 100]} 
                stroke="#8B8FA3" 
                fontSize={8} 
                fontFamily="Courier New"
                tickLine={false} 
                axisLine={false} 
                tickFormatter={(val) => `${val}%`}
              />
              <Tooltip 
                contentStyle={{
                  backgroundColor: '#181926',
                  borderColor: '#3F446F',
                  borderRadius: '6px',
                  fontFamily: 'Courier New',
                  fontSize: '10px',
                  color: '#F0F2FA'
                }}
              />
              <Line 
                type="monotone" 
                dataKey="score" 
                stroke={tierStyles.stop1} 
                strokeWidth={3} 
                dot={{ r: 4, stroke: '#181926', strokeWidth: 1 }}
                activeDot={{ r: 6 }}
                animationDuration={800}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* WEEKLY Heatmap grid row */}
        <div className="border-t border-cyber-border/30 pt-4 mt-4 text-left">
          <h4 className="text-[10px] font-tech text-cyber-text-bright uppercase tracking-wider mb-2.5 flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-cyber-mint" />
            WEEKLY_CHECK-IN_HEATMAP (28D GRID)
          </h4>
          
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* Grid display */}
            <div className="grid grid-flow-col grid-rows-7 gap-1.5">
              {heatmapData.map((cell, idx) => (
                <div 
                  key={idx}
                  className={`w-3 h-3 rounded-sm border transition-all duration-300 hover:scale-125 ${getHeatmapColor(cell.state)}`}
                  title={`${cell.month} ${cell.day}: ${cell.state.toUpperCase()}`}
                />
              ))}
            </div>

            {/* Legends */}
            <div className="flex flex-col gap-1.5 text-[9px] font-tech text-cyber-text-dim border-l border-cyber-border/30 pl-4">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-cyber-mint border border-cyber-mint/40" />
                <span>COMPLETED</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-cyber-amber border border-cyber-amber/40" />
                <span>STREAK FROZEN</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-rose-500/30 border border-rose-500/50" />
                <span>MISSED QUEST</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-cyber-card/40 border border-cyber-border/40" />
                <span>NO RECORD</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
