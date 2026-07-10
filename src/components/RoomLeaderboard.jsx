import React, { useEffect, useState } from 'react';
import { Star, Flame, Trophy, Award, Users } from 'lucide-react';

export default function RoomLeaderboard({ leaderboard, currentUser }) {
  const [rankBy, setRankBy] = useState('completions'); // 'completions' | 'streak'
  const [mounted, setMounted] = useState(false);

  // Trigger animation mount delay
  useEffect(() => {
    // Small timeout to allow render layout to settle before starting transition width
    const timer = setTimeout(() => setMounted(true), 100);
    return () => clearTimeout(timer);
  }, []);

  // Sort and rank users
  const sortedLeaderboard = [...leaderboard].sort((a, b) => {
    if (rankBy === 'completions') {
      return (b.completedChallenges || 0) - (a.completedChallenges || 0);
    } else {
      return (b.currentStreak || 0) - (a.currentStreak || 0);
    }
  });

  // Find max value in sorting metric to determine percentage widths
  const maxValue = sortedLeaderboard.reduce((max, u) => {
    const val = rankBy === 'completions' ? (u.completedChallenges || 0) : (u.currentStreak || 0);
    return val > max ? val : max;
  }, 1);

  return (
    <div className="tactile-panel border-cyber-border rounded-xl p-6 bg-cyber-panel/40 flex flex-col min-h-[450px]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-cyber-border/40 mb-6 gap-4 text-left">
        <h3 className="text-sm font-tech text-cyber-mint tracking-wider uppercase flex items-center gap-2">
          <Trophy className="w-5 h-5 text-cyber-mint animate-pulse" />
          ROOM_LEADERBOARD_RACE
        </h3>
        
        {/* Toggle selectors */}
        <div className="flex bg-cyber-card border border-cyber-border rounded p-0.5 self-start sm:self-auto">
          <button
            onClick={() => {
              setMounted(false);
              setRankBy('completions');
              setTimeout(() => setMounted(true), 50);
            }}
            className={`px-3 py-1 text-[10px] font-tech font-bold uppercase rounded tracking-wider transition-all cursor-pointer ${
              rankBy === 'completions'
                ? 'bg-cyber-mint/20 text-cyber-mint border border-cyber-mint/30'
                : 'text-cyber-text-dim hover:text-cyber-text-bright'
            }`}
          >
            Quest Completions
          </button>
          <button
            onClick={() => {
              setMounted(false);
              setRankBy('streak');
              setTimeout(() => setMounted(true), 50);
            }}
            className={`px-3 py-1 text-[10px] font-tech font-bold uppercase rounded tracking-wider transition-all cursor-pointer ${
              rankBy === 'streak'
                ? 'bg-cyber-mint/20 text-cyber-mint border border-cyber-mint/30'
                : 'text-cyber-text-dim hover:text-cyber-text-bright'
            }`}
          >
            Streak Length
          </button>
        </div>
      </div>

      <p className="text-xs text-cyber-text-dim mb-6 text-left">
        Compare your performance metrics dynamically against other room members in real-time. Staggered bar racing updates on mount.
      </p>

      {/* Leaderboard entries bar race */}
      <div className="space-y-6 flex-1">
        {sortedLeaderboard.map((member, idx) => {
          const isSelf = member.rollNumber === currentUser.rollNumber;
          const scoreValue = rankBy === 'completions' ? (member.completedChallenges || 0) : (member.currentStreak || 0);
          
          // Calculate percentage width relative to max score
          const widthPercentage = Math.max((scoreValue / maxValue) * 100, 8); // Minimum 8% width for visibility

          // Icons for top ranks
          const getRankBadge = (rankIdx) => {
            switch (rankIdx) {
              case 0: return <Trophy className="w-4 h-4 text-cyber-amber" />;
              case 1: return <Award className="w-4 h-4 text-slate-300" />;
              case 2: return <Award className="w-4 h-4 text-amber-600" />;
              default: return <span className="font-tech text-xs text-cyber-text-dim font-bold">#{String(rankIdx + 1).padStart(2, '0')}</span>;
            }
          };

          return (
            <div key={member.rollNumber} className="flex flex-col gap-1.5 text-left">
              {/* Top details row */}
              <div className="flex items-center justify-between text-xs font-tech">
                <div className="flex items-center gap-2.5">
                  <div className="w-6 flex justify-center">
                    {getRankBadge(idx)}
                  </div>
                  <span className={`font-bold uppercase ${isSelf ? 'text-cyber-mint' : 'text-cyber-text-bright'}`}>
                    {member.name} {isSelf && '(You)'}
                  </span>
                  <span className="text-[9px] text-cyber-text-dim bg-cyber-card border border-cyber-border/40 px-1.5 py-0.25 rounded uppercase">
                    {member.rollNumber}
                  </span>
                </div>
                
                <span className={`font-bold ${isSelf ? 'text-cyber-mint' : 'text-cyber-text-bright'}`}>
                  {scoreValue} {rankBy === 'completions' ? 'QUESTS' : 'DAYS'}
                </span>
              </div>

              {/* Staggered grow horizontal bar */}
              <div className="w-full h-4 bg-cyber-card/60 rounded border border-cyber-border/30 overflow-hidden relative">
                <div 
                  className={`h-full transition-all rounded-r duration-700 ease-out ${
                    isSelf 
                      ? 'bg-gradient-to-r from-cyber-mint to-cyan-500 shadow-[0_0_10px_rgba(0,255,102,0.2)]' 
                      : 'bg-cyber-border'
                  }`}
                  style={{
                    width: mounted ? `${widthPercentage}%` : '0%',
                    transition: 'width 800ms cubic-bezier(0.25, 1, 0.5, 1)',
                    transitionDelay: `${idx * 80}ms`
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer statistics summaries */}
      <div className="mt-8 pt-4 border-t border-cyber-border/30 flex items-center justify-between text-[10px] font-tech text-cyber-text-dim">
        <span className="flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5 text-cyber-mint" />
          TOTAL MEMBERS: {leaderboard.length}
        </span>
        <span>RACING STATUS: SYNCED</span>
      </div>
    </div>
  );
}
