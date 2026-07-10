import React, { useState } from 'react';
import { Cpu, RefreshCw, Edit, ShieldCheck, AlertCircle, Sparkles } from 'lucide-react';

export default function DailyChallengePanel({ challenges, onGenerateDaily, onOverrideDaily }) {
  const [loading, setLoading] = useState(false);
  const [showOverride, setShowOverride] = useState(false);
  const [showAISprint, setShowAISprint] = useState(false);
  
  // Custom override fields
  const [overrideTitle, setOverrideTitle] = useState('');
  const [overrideSlug, setOverrideSlug] = useState('');
  const [overrideDifficulty, setOverrideDifficulty] = useState('Medium');

  // AI Sprint theme
  const [sprintTheme, setSprintTheme] = useState('');

  const dateStr = new Date().toISOString().split('T')[0];
  const dailyChallengeId = `lc-daily-${dateStr}`;
  const currentDaily = challenges.find(c => c.id === dailyChallengeId);

  const handleGenerate = async () => {
    try {
      setLoading(true);
      await onGenerateDaily();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleOverrideSubmit = async (e) => {
    e.preventDefault();
    if (!overrideTitle || !overrideSlug) return;
    
    try {
      setLoading(true);
      await onOverrideDaily({
        title: overrideTitle,
        leetcodeSlug: overrideSlug.toLowerCase().trim(),
        difficulty: overrideDifficulty
      });
      
      setOverrideTitle('');
      setOverrideSlug('');
      setOverrideDifficulty('Medium');
      setShowOverride(false);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAISprintSubmit = async (e) => {
    e.preventDefault();
    if (!sprintTheme) return;

    try {
      setLoading(true);
      const token = localStorage.getItem('stakeup_token');
      const res = await fetch('/api/challenges/weekly-custom', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ theme: sprintTheme })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to generate AI sprint.');
      }

      const data = await res.json();
      alert(`✨ Gemini AI Sprint Created: "${data.theme}"! Published 3 coding quests to the feed.`);
      
      setSprintTheme('');
      setShowAISprint(false);
      
      // Force reload parent data
      await onGenerateDaily(); // Trick to trigger reload
    } catch (err) {
      console.error(err);
      alert(`API Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="tactile-panel border-cyber-border rounded-xl p-6 bg-cyber-panel/40 text-left space-y-6">
      
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-cyber-border/40">
        <h3 className="text-sm font-tech text-cyber-text-bright tracking-wider uppercase flex items-center gap-2">
          <Cpu className="w-5 h-5 text-cyber-mint animate-pulse" />
          DAILY_LEETCODE_CHALLENGE_AUTOMATION
        </h3>
        <span className="text-[10px] font-tech text-cyber-text-dim">
          NODE: LC_SYNC_ACTIVE
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Pinned daily challenge status details */}
        <div className="md:col-span-2 space-y-4">
          {currentDaily ? (
            <div className="p-4 rounded-lg bg-cyber-mint/5 border border-cyber-mint/30 space-y-3 relative overflow-hidden">
              <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-cyber-mint animate-ping" />
              
              <div className="flex items-center gap-2">
                <span className="text-[8px] font-tech text-cyber-mint bg-cyber-mint/15 border border-cyber-mint/30 px-2 py-0.5 rounded uppercase">
                  ACTIVE_TODAY
                </span>
                <span className="text-[8px] font-tech text-cyber-amber bg-cyber-amber/10 border border-cyber-amber/30 px-2 py-0.5 rounded uppercase font-mono">
                  {currentDaily.rewardCreditsOnSuccess} CRD Reward
                </span>
              </div>

              <h4 className="text-sm font-bold text-cyber-text-bright">
                {currentDaily.title}
              </h4>
              <p className="text-[11px] text-cyber-text-dim leading-relaxed">
                {currentDaily.description}
              </p>

              <div className="pt-2 flex items-center gap-4 text-[10px] font-tech text-cyber-text-dim border-t border-cyber-border/20">
                <span>STAKE REQUIRED: <strong className="text-cyber-mint font-display">${currentDaily.stakeRequired} STK</strong></span>
                <span>TYPE: <strong className="text-cyan-400">AUTOMATIC_API</strong></span>
              </div>
            </div>
          ) : (
            <div className="p-6 rounded-lg border border-dashed border-cyber-border text-center space-y-3 flex flex-col items-center justify-center min-h-[140px]">
              <AlertCircle className="w-8 h-8 text-cyber-text-dim/60" />
              <h4 className="text-xs font-tech text-cyber-text-dim uppercase tracking-widest">
                NO DAILY CHALLENGE PUBLISHED FOR TODAY
              </h4>
              <p className="text-[10px] text-cyber-text-dim/70 max-w-sm">
                Initiate GraphQL lookup to fetch today's active question directly from Leetcode public database.
              </p>
            </div>
          )}
        </div>

        {/* Action buttons */}
        <div className="flex flex-col gap-3 justify-center">
          <button
            onClick={handleGenerate}
            disabled={loading}
            className="w-full py-2.5 border border-cyber-mint bg-cyber-mint/10 hover:bg-cyber-mint/20 text-cyber-mint rounded font-tech text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_15px_rgba(0,255,102,0.05)]"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Sync from LeetCode
          </button>
          
          <button
            onClick={() => {
              setShowOverride(!showOverride);
              setShowAISprint(false);
            }}
            className="w-full py-2.5 border border-cyber-border bg-cyber-card/20 hover:bg-cyber-card/45 text-cyber-text-bright rounded font-tech text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Edit className="w-4 h-4" />
            {showOverride ? 'Cancel Override' : 'Swap Problem (Override)'}
          </button>

          <button
            onClick={() => {
              setShowAISprint(!showAISprint);
              setShowOverride(false);
            }}
            className="w-full py-2.5 border border-cyan-400 bg-cyan-950/20 hover:bg-cyan-950/40 text-cyan-300 rounded font-tech text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {showAISprint ? 'Cancel AI Sprint' : 'Generate AI Weekly Sprint'}
          </button>
        </div>

      </div>

      {/* Slide-out Override Form */}
      {showOverride && (
        <form onSubmit={handleOverrideSubmit} className="p-4 rounded-lg bg-cyber-card/30 border border-cyber-border/70 space-y-4 animate-scale-up">
          <h4 className="text-xs font-tech text-cyber-amber uppercase tracking-wider font-bold flex items-center gap-2">
            <Edit className="w-3.5 h-3.5 text-cyber-amber" />
            PROVISION_CUSTOM_DAILY_OVERRIDE
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label className="text-[9px] font-tech text-cyber-text-dim uppercase tracking-wider block">Question Title</label>
              <input 
                type="text"
                required
                value={overrideTitle}
                onChange={(e) => setOverrideTitle(e.target.value)}
                placeholder="e.g. Reverse Linked List"
                className="w-full bg-cyber-bg border border-cyber-border text-cyber-text-bright rounded px-3 py-2 text-xs focus:border-cyber-mint focus:outline-none font-tech"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[9px] font-tech text-cyber-text-dim uppercase tracking-wider block">LeetCode Slug</label>
              <input 
                type="text"
                required
                value={overrideSlug}
                onChange={(e) => setOverrideSlug(e.target.value)}
                placeholder="e.g. reverse-linked-list"
                className="w-full bg-cyber-bg border border-cyber-border text-cyber-text-bright rounded px-3 py-2 text-xs focus:border-cyber-mint focus:outline-none font-tech lowercase"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[9px] font-tech text-cyber-text-dim uppercase tracking-wider block">Difficulty</label>
              <select 
                value={overrideDifficulty}
                onChange={(e) => setOverrideDifficulty(e.target.value)}
                className="w-full bg-cyber-bg border border-cyber-border text-cyber-text-bright rounded px-3 py-2 text-xs focus:border-cyber-mint focus:outline-none font-tech"
              >
                <option value="Easy">Easy (10 CRD)</option>
                <option value="Medium">Medium (20 CRD)</option>
                <option value="Hard">Hard (35 CRD)</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2 border border-cyber-amber bg-cyber-amber/10 hover:bg-cyber-amber/20 text-cyber-amber rounded font-tech text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" /> Save Challenge Override
          </button>
        </form>
      )}

      {/* Slide-out Gemini AI Weekly Sprint Form */}
      {showAISprint && (
        <form onSubmit={handleAISprintSubmit} className="p-4 rounded-lg bg-cyan-950/10 border border-cyan-500/30 space-y-4 animate-scale-up">
          <h4 className="text-xs font-tech text-cyan-300 uppercase tracking-wider font-bold flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-cyan-300 animate-pulse" />
            GEMINI_AI_WEEKLY_SPRINT_GENERATOR
          </h4>

          <div className="space-y-2">
            <label className="text-[9px] font-tech text-cyber-text-dim uppercase tracking-wider block">
              Describe Sprint Topic / Theme
            </label>
            <div className="flex gap-3">
              <input 
                type="text"
                required
                value={sprintTheme}
                onChange={(e) => setSprintTheme(e.target.value)}
                placeholder="e.g. Dynamic Programming Optimization, Binary Trees depth-first-search..."
                className="flex-1 bg-cyber-bg border border-cyber-border text-cyber-text-bright rounded px-3 py-3 text-xs focus:border-cyan-400 focus:outline-none font-tech"
              />
              <button
                type="submit"
                disabled={loading || !sprintTheme}
                className="px-6 py-2 border border-cyan-400 bg-cyan-400/10 hover:bg-cyan-400/20 text-cyan-300 rounded font-tech text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {loading ? 'Synthesizing...' : 'Generate Sprint'}
              </button>
            </div>
            <p className="text-[9px] text-cyber-text-dim/80 leading-relaxed pt-1">
              Gemini will automatically generate a challenge overview and query the Leetcode database to select 3 relevant challenges of ascending difficulty to publish on the quest feed.
            </p>
          </div>
        </form>
      )}

    </div>
  );
}
