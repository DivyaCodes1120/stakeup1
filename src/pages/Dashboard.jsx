import React, { useEffect, useState } from 'react';
import StudentIdCard from '../components/StudentIdCard';
import BalanceDisplay from '../components/BalanceDisplay';
import TransactionList from '../components/TransactionList';
import QuestFeed from '../components/QuestFeed';
import ActiveQuests from '../components/ActiveQuests';
import JoinModal from '../components/JoinModal';
import MockQRScanner from '../components/MockQRScanner';
import FacultyQueue from '../components/FacultyQueue';
import Marketplace from '../components/Marketplace';
import PerkAdmin from '../components/PerkAdmin';
import AdminAnalytics from '../components/AdminAnalytics';
import SystemConfigPanel from '../components/SystemConfigPanel';
import AuditLog from '../components/AuditLog';
import DailyChallengePanel from '../components/DailyChallengePanel';
import ProgressDashboard from '../components/ProgressDashboard';
import RoomLeaderboard from '../components/RoomLeaderboard';
import { supabase } from '../lib/supabase';
import { Terminal, ShieldAlert, Cpu, RefreshCw, Users, User, CheckCircle, XCircle, ShoppingBag, Gift, X, Ticket, FileText, BarChart2, LogOut } from 'lucide-react';

export default function Dashboard({ user, onLogout }) {
  const [student, setStudent] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [challenges, setChallenges] = useState([]);
  const [stakes, setStakes] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [perks, setPerks] = useState([]);
  const [redemptions, setRedemptions] = useState([]);
  const [systemConfig, setSystemConfig] = useState(null);
  const [attendanceBoosts, setAttendanceBoosts] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [dailyProgress, setDailyProgress] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [simulating, setSimulating] = useState(false);
  
  const [selectedChallenge, setSelectedChallenge] = useState(null);
  const [activeQRChallenge, setActiveQRChallenge] = useState(null);
  const [selectedPerk, setSelectedPerk] = useState(null);
  
  // View toggle: 'student' | 'marketplace' | 'faculty'
  const isStudent = user.role === 'student';
  const [viewMode, setViewMode] = useState(isStudent ? 'student' : 'faculty');
  
  // Faculty Deck sub-tabs: 'submissions' | 'perks' | 'analytics' | 'settings' | 'audit'
  const [facultyTab, setFacultyTab] = useState('submissions');

  const getHeaders = () => {
    const token = localStorage.getItem('stakeup_token');
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };
  };

  // Fetch initial data
  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const headers = getHeaders();

      const studentRes = await fetch('/api/student', { headers });
      if (!studentRes.ok) throw new Error('Failed to fetch student data');
      const studentData = await studentRes.json();
      setStudent(studentData);

      const txRes = await fetch('/api/transactions', { headers });
      if (!txRes.ok) throw new Error('Failed to fetch transaction logs');
      const txData = await txRes.json();
      setTransactions(txData);

      const challengeRes = await fetch('/api/challenges', { headers });
      if (!challengeRes.ok) throw new Error('Failed to fetch challenges list');
      const challengeData = await challengeRes.json();
      setChallenges(challengeData);

      const stakesRes = await fetch('/api/stakes', { headers });
      if (!stakesRes.ok) throw new Error('Failed to fetch stake records');
      const stakesData = await stakesRes.json();
      setStakes(stakesData);

      const subRes = await fetch('/api/submissions', { headers });
      if (!subRes.ok) throw new Error('Failed to fetch submissions list');
      const subData = await subRes.json();
      setSubmissions(subData);

      const perksRes = await fetch('/api/perks', { headers });
      if (!perksRes.ok) throw new Error('Failed to fetch perks list');
      const perksData = await perksRes.json();
      setPerks(perksData);

      const redRes = await fetch('/api/redemptions', { headers });
      if (!redRes.ok) throw new Error('Failed to fetch redemptions list');
      const redData = await redRes.json();
      setRedemptions(redData);

      const configRes = await fetch('/api/system-config', { headers });
      if (!configRes.ok) throw new Error('Failed to fetch system configurations');
      const configData = await configRes.json();
      setSystemConfig(configData);

      const boostRes = await fetch('/api/attendance-boosts', { headers });
      if (!boostRes.ok) throw new Error('Failed to fetch attendance boost log');
      const boostData = await boostRes.json();
      setAttendanceBoosts(boostData);

      const auditRes = await fetch('/api/audit-log', { headers });
      if (!auditRes.ok) throw new Error('Failed to fetch chronological audit log');
      const auditData = await auditRes.json();
      setAuditLogs(auditData);

      const progressRes = await fetch('/api/daily-progress', { headers });
      if (progressRes.ok) {
        const progressData = await progressRes.json();
        setDailyProgress(progressData);
      }

      const leaderboardRes = await fetch('/api/students/leaderboard', { headers });
      if (leaderboardRes.ok) {
        const leaderboardData = await leaderboardRes.json();
        setLeaderboard(leaderboardData);
      }

    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Run deadline checking sweep once on load
  const runDeadlineCheck = async () => {
    try {
      await fetch('/api/stakes/check-deadlines', { method: 'POST' });
    } catch (err) {
      console.error('Error auto-resolving deadlines:', err);
    }
  };

  useEffect(() => {
    const init = async () => {
      await runDeadlineCheck();
      await fetchData();
    };
    init();
  }, [user]);

  // Supabase Realtime Subscription Integration
  useEffect(() => {
    if (!student || !student.rollNumber) return;

    console.log(`[Supabase Realtime] Subscribing to student row UPDATEs for rollNumber: ${student.rollNumber}`);

    const channel = supabase
      .channel('schema-db-changes')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'students',
          filter: `rollNumber=eq.${student.rollNumber}`
        },
        (payload) => {
          console.log('[Supabase Realtime] Row update message captured:', payload.new);
          // Update student balances locally
          setStudent(prev => {
            if (!prev) return prev;
            return {
              ...prev,
              mockMoneyBalance: payload.new.mockMoneyBalance,
              rewardCreditsBalance: payload.new.rewardCreditsBalance
            };
          });
          
          // Re-fetch transactions ledger to keep timeline list synced
          fetchData();
        }
      )
      .subscribe();

    return () => {
      console.log('[Supabase Realtime] Unsubscribing channel listener.');
      channel.unsubscribe();
    };
  }, [student?.rollNumber]);

  // Handle joining a challenge (locking a stake)
  const handleJoinChallenge = async (challengeId) => {
    try {
      setSimulating(true);
      const res = await fetch('/api/challenges/join', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ challengeId })
      });

      if (!res.ok) {
        const errorData = await res.json();
        alert(`Failed to Join Challenge: ${errorData.error}`);
        return;
      }

      const data = await res.json();
      
      setStudent(data.student);
      setStakes(prev => [...prev, data.stakeRecord]);
      setTransactions(prev => [data.transaction, ...prev]);
      
      const challRes = await fetch('/api/challenges', { headers: getHeaders() });
      const challData = await challRes.json();
      setChallenges(challData);

      setSelectedChallenge(null);
      await fetchData();

    } catch (err) {
      console.error(err);
      alert(`Network error joining challenge: ${err.message}`);
    } finally {
      setSimulating(false);
    }
  };

  // Handle proof verification submission
  const handleSubmitProof = async (stakeRecordId, type, proofData) => {
    try {
      setSimulating(true);
      const res = await fetch('/api/submissions', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ stakeRecordId, type, proofData })
      });

      if (!res.ok) {
        const errorData = await res.json();
        alert(`Verification failed: ${errorData.error}`);
        return;
      }

      const data = await res.json();
      
      setStudent(data.student);
      setStakes(prev => prev.map(s => s.id === data.stakeRecord.id ? data.stakeRecord : s));
      setSubmissions(prev => [...prev, data.submission]);
      
      if (type === 'qr' || type === 'api') {
        alert(`🎉 Success! Quest verified successfully via ${type.toUpperCase()}. Staked funds returned & credits awarded.`);
        await fetchData();
      } else {
        alert("📷 Proof uploaded! Submissions logged as 'PENDING'. Awaiting faculty approval.");
        await fetchData();
      }

      setActiveQRChallenge(null);

    } catch (err) {
      console.error(err);
      alert(`Submission error: ${err.message}`);
    } finally {
      setSimulating(false);
    }
  };

  // Handle resolve pending submission (Faculty review)
  const handleResolveSubmission = async (submissionId, action) => {
    try {
      setSimulating(true);
      const res = await fetch('/api/submissions/resolve', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ submissionId, action })
      });

      if (!res.ok) {
        const errorData = await res.json();
        alert(`Failed to resolve submission: ${errorData.error}`);
        return;
      }

      alert(action === 'approve' 
        ? "✅ Submission approved! Student rewarded." 
        : "❌ Submission rejected. Staked funds forfeited."
      );

      await fetchData();

    } catch (err) {
      console.error(err);
      alert(`Network error during resolution: ${err.message}`);
    } finally {
      setSimulating(false);
    }
  };

  // Handle redeeming a perk
  const handleRedeemPerk = async (perkId) => {
    try {
      setSimulating(true);
      const res = await fetch('/api/perks/redeem', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ perkId })
      });

      if (!res.ok) {
        const errorData = await res.json();
        alert(`Failed to redeem perk: ${errorData.error}`);
        return;
      }

      const data = await res.json();
      
      setStudent(data.student);
      setRedemptions(prev => [data.redemptionRecord, ...prev]);
      setPerks(prev => prev.map(p => p.id === data.perk.id ? data.perk : p));

      alert(`🎟️ Success! Perk redeemed. Code: ${data.redemptionRecord.redemptionCode}. Visual voucher added to your Redemptions list.`);
      
      await fetchData();
      setSelectedPerk(null);

    } catch (err) {
      console.error(err);
      alert(`Redemption error: ${err.message}`);
    } finally {
      setSimulating(false);
    }
  };

  // Handle adding a new perk (Admin)
  const handleAddPerk = async (perkData) => {
    try {
      setSimulating(true);
      const res = await fetch('/api/perks', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(perkData)
      });

      if (!res.ok) {
        const errorData = await res.json();
        alert(`Failed to add perk: ${errorData.error}`);
        return;
      }

      alert("🎁 New perk successfully provisioned in campus store catalog!");
      await fetchData();

    } catch (err) {
      console.error(err);
      alert(`Error provisioning perk: ${err.message}`);
    } finally {
      setSimulating(false);
    }
  };

  // Handle updating a perk (Admin)
  const handleUpdatePerk = async (perkId, updateData) => {
    try {
      setSimulating(true);
      const res = await fetch('/api/perks/update', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ perkId, ...updateData })
      });

      if (!res.ok) {
        const errorData = await res.json();
        alert(`Failed to update perk: ${errorData.error}`);
        return;
      }

      alert("🔧 Perk configuration successfully saved.");
      await fetchData();

    } catch (err) {
      console.error(err);
      alert(`Error updating perk: ${err.message}`);
    } finally {
      setSimulating(false);
    }
  };

  // Handle saving System Caps Config (Admin)
  const handleSaveConfig = async (newConfig) => {
    try {
      setSimulating(true);
      const res = await fetch('/api/system-config', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(newConfig)
      });

      if (!res.ok) {
        const errorData = await res.json();
        alert(`Failed to save config: ${errorData.error}`);
        return;
      }

      const data = await res.json();
      setSystemConfig(data.systemConfig);
      await fetchData();

    } catch (err) {
      console.error(err);
      alert(`Error saving system configs: ${err.message}`);
    } finally {
      setSimulating(false);
    }
  };

  // Handle generating daily LeetCode challenge (Admin/Faculty)
  const handleGenerateDailyChallenge = async () => {
    try {
      const res = await fetch('/api/challenges/daily/generate', {
        method: 'POST',
        headers: getHeaders()
      });

      if (!res.ok) {
        const errorData = await res.json();
        alert(`Failed to sync LeetCode: ${errorData.error}`);
        return;
      }

      alert("🚀 LeetCode Daily Challenge synced and published as open coding challenge!");
      await fetchData();
    } catch (err) {
      console.error(err);
      alert(`Network error syncing LeetCode: ${err.message}`);
    }
  };

  // Handle custom daily LeetCode override (Admin/Faculty)
  const handleOverrideDailyChallenge = async (overrideData) => {
    try {
      const res = await fetch('/api/challenges/daily/override', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(overrideData)
      });

      if (!res.ok) {
        const errorData = await res.json();
        alert(`Failed to override challenge: ${errorData.error}`);
        return;
      }

      alert("🔧 Custom LeetCode override challenge published!");
      await fetchData();
    } catch (err) {
      console.error(err);
      alert(`Network error: ${err.message}`);
    }
  };

  if (loading && !student) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-cyber-bg text-cyber-mint p-6">
        <Cpu className="w-12 h-12 text-cyber-mint animate-spin mb-4" />
        <p className="font-tech text-sm uppercase tracking-widest text-cyber-mint">INITIALIZING SECURE HANDSHAKE...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-cyber-bg text-rose-400 p-6">
        <ShieldAlert className="w-16 h-16 mb-4 animate-bounce" />
        <h2 className="text-xl font-display uppercase tracking-widest mb-2">SYSTEM ERROR DETECTED</h2>
        <p className="text-xs font-tech text-cyber-text-dim mb-6 max-w-md text-center">{error}</p>
        <button 
          onClick={fetchData} 
          className="px-4 py-2 border-2 border-rose-400 bg-rose-400/10 rounded font-tech text-xs font-bold uppercase tracking-wider hover:bg-rose-400 hover:text-cyber-bg transition-colors"
        >
          RETRY CONNECTION
        </button>
      </div>
    );
  }

  // Calculate locked stakes
  const lockedStakes = stakes.filter(s => s.status === 'locked');
  const lockedMockMoney = lockedStakes.reduce((sum, s) => sum + s.amountStaked, 0);

  // Extract challenge lists
  const joinedChallengeIds = lockedStakes.map(s => s.challengeId);
  const activeQuests = challenges.filter(c => joinedChallengeIds.includes(c.id));

  // Resolved historical lists
  const returnedStakes = stakes.filter(s => s.status === 'returned');
  const forfeitedStakes = stakes.filter(s => s.status === 'forfeited');
  
  const completedChallenges = challenges.filter(c => returnedStakes.some(s => s.challengeId === c.id));
  const failedChallenges = challenges.filter(c => forfeitedStakes.some(s => s.challengeId === c.id));

  // Pending reviews count
  const pendingReviewsCount = submissions.filter(s => s.status === 'pending').length;

  return (
    <div className="min-h-screen bg-cyber-bg text-cyber-text-bright scanlines grid-mesh pb-12">
      {/* Upper Status Bar */}
      <div className="border-b border-cyber-border bg-cyber-panel/85 sticky top-0 z-50 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative flex items-center justify-center w-6 h-6 rounded border border-cyber-mint/30 bg-cyber-mint/5">
              <Terminal className="w-3.5 h-3.5 text-cyber-mint animate-pulse" />
            </div>
            <h1 className="text-sm font-tech font-bold uppercase tracking-widest text-cyber-text-bright">
              STAKEUP <span className="text-cyber-mint">//</span> VAULT_NODE_01
            </h1>
          </div>
          
          {/* View Mode Tabs Selector */}
          <div className="flex items-center gap-1 bg-cyber-card border border-cyber-border rounded-lg p-0.5">
            {isStudent ? (
              <>
                <button
                  onClick={() => setViewMode('student')}
                  className={`px-3 py-1 text-xs font-tech font-bold rounded uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer ${
                    viewMode === 'student'
                      ? 'bg-cyber-mint/20 border border-cyber-mint/40 text-cyber-mint'
                      : 'text-cyber-text-dim hover:text-cyber-text-bright'
                  }`}
                >
                  <User className="w-3.5 h-3.5" /> Student Vault
                </button>
                <button
                  onClick={() => setViewMode('leaderboard')}
                  className={`px-3 py-1 text-xs font-tech font-bold rounded uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer ${
                    viewMode === 'leaderboard'
                      ? 'bg-cyber-mint/20 border border-cyber-mint/40 text-cyber-mint'
                      : 'text-cyber-text-dim hover:text-cyber-text-bright'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" /> Leaderboard
                </button>
                <button
                  onClick={() => setViewMode('marketplace')}
                  className={`px-3 py-1 text-xs font-tech font-bold rounded uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer ${
                    viewMode === 'marketplace'
                      ? 'bg-cyber-mint/20 border border-cyber-mint/40 text-cyber-mint'
                      : 'text-cyber-text-dim hover:text-cyber-text-bright'
                  }`}
                >
                  <ShoppingBag className="w-3.5 h-3.5" /> Marketplace
                </button>
              </>
            ) : (
              <button
                className="px-4 py-1 text-xs font-tech font-bold rounded uppercase tracking-wider bg-cyber-mint/20 border border-cyber-mint/40 text-cyber-mint flex items-center gap-1.5 cursor-default"
              >
                <Users className="w-3.5 h-3.5" /> Faculty Deck
              </button>
            )}
          </div>

          <div className="hidden sm:flex items-center gap-4 text-xs font-tech">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-cyber-mint animate-ping mr-1 inline-block" />
              <span className="text-cyber-mint/90 uppercase">DB STATUS: ONLINE</span>
            </div>
            
            <button 
              onClick={fetchData} 
              disabled={loading}
              className="p-1.5 border border-cyber-border rounded hover:border-cyber-mint hover:text-cyber-mint transition-colors text-cyber-text-dim cursor-pointer"
              title="Refresh ledger"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>

            <button
              onClick={onLogout}
              className="p-1.5 border border-rose-500/40 rounded text-rose-400 hover:bg-rose-500 hover:text-cyber-bg transition-all cursor-pointer"
              title="Sign Out Session"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Container */}
      <div className="max-w-6xl mx-auto px-4 mt-8 space-y-8">
        
        {/* Balance Display if student */}
        {isStudent && student && (
          <div className="space-y-6">
            <BalanceDisplay 
              mockMoney={student.mockMoneyBalance} 
              rewardCredits={student.rewardCreditsBalance} 
              lockedMockMoney={lockedMockMoney}
              creditTransactions={transactions}
            />
            {viewMode === 'student' && (
              <ProgressDashboard 
                student={student} 
                activeQuests={activeQuests} 
                dailyProgress={dailyProgress} 
              />
            )}
          </div>
        )}

        {/* ==================== SCREEN SWITCH CONTROLLERS ==================== */}

        {!isStudent && (
          /* ==================== FACULTY DECK VIEW ==================== */
          <div className="space-y-8">
            
            {/* Faculty daily challenge automation pinned at top */}
            <DailyChallengePanel 
              challenges={challenges}
              onGenerateDaily={handleGenerateDailyChallenge}
              onOverrideDaily={handleOverrideDailyChallenge}
            />

            {/* Faculty sub-navigation tabs */}
            <div className="flex flex-wrap items-center gap-2 border-b border-cyber-border/40 pb-4 mb-6">
              <button 
                onClick={() => setFacultyTab('submissions')}
                className={`px-3 py-1.5 font-tech text-xs rounded uppercase tracking-wider border cursor-pointer transition-all ${
                  facultyTab === 'submissions'
                    ? 'bg-cyber-mint/20 border-cyber-mint text-cyber-mint shadow-[0_0_10px_rgba(0,255,102,0.15)]'
                    : 'border-cyber-border text-cyber-text-dim hover:text-cyber-text-bright'
                }`}
              >
                Verification Queue ({pendingReviewsCount})
              </button>
              <button 
                onClick={() => setFacultyTab('perks')}
                className={`px-3 py-1.5 font-tech text-xs rounded uppercase tracking-wider border cursor-pointer transition-all ${
                  facultyTab === 'perks'
                    ? 'bg-cyber-mint/20 border-cyber-mint text-cyber-mint shadow-[0_0_10px_rgba(0,255,102,0.15)]'
                    : 'border-cyber-border text-cyber-text-dim hover:text-cyber-text-bright'
                }`}
              >
                Stock Manager
              </button>
              <button 
                onClick={() => setFacultyTab('analytics')}
                className={`px-3 py-1.5 font-tech text-xs rounded uppercase tracking-wider border cursor-pointer transition-all ${
                  facultyTab === 'analytics'
                    ? 'bg-cyber-mint/20 border-cyber-mint text-cyber-mint shadow-[0_0_10px_rgba(0,255,102,0.15)]'
                    : 'border-cyber-border text-cyber-text-dim hover:text-cyber-text-bright'
                }`}
              >
                Analytics Console
              </button>
              <button 
                onClick={() => setFacultyTab('settings')}
                className={`px-3 py-1.5 font-tech text-xs rounded uppercase tracking-wider border cursor-pointer transition-all ${
                  facultyTab === 'settings'
                    ? 'bg-cyber-mint/20 border-cyber-mint text-cyber-mint shadow-[0_0_10px_rgba(0,255,102,0.15)]'
                    : 'border-cyber-border text-cyber-text-dim hover:text-cyber-text-bright'
                }`}
              >
                System Config Caps
              </button>
              <button 
                onClick={() => setFacultyTab('audit')}
                className={`px-3 py-1.5 font-tech text-xs rounded uppercase tracking-wider border cursor-pointer transition-all ${
                  facultyTab === 'audit'
                    ? 'bg-cyber-mint/20 border-cyber-mint text-cyber-mint shadow-[0_0_10px_rgba(0,255,102,0.15)]'
                    : 'border-cyber-border text-cyber-text-dim hover:text-cyber-text-bright'
                }`}
              >
                Audit Ledger
              </button>
            </div>

            {/* Sub-tab views */}
            {facultyTab === 'submissions' && (
              <FacultyQueue 
                submissions={submissions}
                challenges={challenges}
                onResolveSubmission={handleResolveSubmission}
              />
            )}

            {facultyTab === 'perks' && (
              <PerkAdmin 
                perks={perks}
                onAddPerk={handleAddPerk}
                onUpdatePerk={handleUpdatePerk}
              />
            )}

            {facultyTab === 'analytics' && (
              <AdminAnalytics 
                student={user}
                stakes={stakes}
                challenges={challenges}
                transactions={transactions}
              />
            )}

            {facultyTab === 'settings' && (
              <SystemConfigPanel 
                initialConfig={systemConfig}
                onSaveConfig={handleSaveConfig}
              />
            )}

            {facultyTab === 'audit' && (
              <AuditLog 
                logs={auditLogs}
                student={user}
              />
            )}
          </div>
        )}

        {isStudent && viewMode === 'marketplace' && (
          /* ==================== CAMPUS STORE MARKETPLACE VIEW ==================== */
          <Marketplace 
            perks={perks}
            redemptions={redemptions}
            student={student}
            onRedeemPerk={setSelectedPerk}
            systemConfig={systemConfig}
            attendanceBoosts={attendanceBoosts}
          />
        )}

        {isStudent && viewMode === 'leaderboard' && (
          /* ==================== ROOM LEADERBOARD RACE VIEW ==================== */
          <div className="max-w-4xl mx-auto">
            <RoomLeaderboard 
              leaderboard={leaderboard} 
              currentUser={student} 
            />
          </div>
        )}

        {isStudent && viewMode === 'student' && (
          /* ==================== STUDENT VAULT VIEW ==================== */
          <div className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              {/* Left Column (Active Quests & available Quest Feed) */}
              <div className="lg:col-span-2 space-y-8">
                
                {/* Active Quests Panel */}
                <ActiveQuests 
                  activeQuests={activeQuests} 
                  stakes={lockedStakes} 
                  submissions={submissions}
                  onSubmitProof={handleSubmitProof}
                  onOpenQRScanner={(quest) => setActiveQRChallenge(quest)}
                />

                {/* Quest Feed Panel */}
                <QuestFeed 
                  challenges={challenges} 
                  joinedChallengeIds={joinedChallengeIds}
                  availableBalance={student.mockMoneyBalance}
                  onSelectChallenge={setSelectedChallenge}
                  systemConfig={systemConfig}
                />
              </div>

              {/* Right Column (Student ID Card & Transaction list Ledger) */}
              <div className="space-y-8">
                {/* Student Wallet ID card widget */}
                <StudentIdCard student={student} />

                {/* Ledger Transactions list */}
                <TransactionList transactions={transactions} />
              </div>

            </div>

            {/* Resolved Historical Quests (Payoff archives) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 border-t border-cyber-border/40 pt-8">
              
              {/* Completed Quests Archive */}
              <div className="tactile-panel border-cyber-border rounded-xl p-6 bg-cyber-panel/20 flex flex-col min-h-[250px]">
                <h3 className="text-sm font-tech text-cyber-mint tracking-wider uppercase border-b border-cyber-border/40 pb-3 mb-4 flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-cyber-mint" />
                  COMPLETED_QUESTS_ARCHIVE
                </h3>
                {completedChallenges.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center py-10 text-center text-xs font-tech text-cyber-text-dim">
                    NO QUESTS ARCHIVED IN SUCCESS VAULT
                  </div>
                ) : (
                  <div className="space-y-3 overflow-y-auto max-h-[300px]">
                    {completedChallenges.map(quest => {
                      const stakeRecord = returnedStakes.find(s => s.challengeId === quest.id);
                      return (
                        <div key={quest.id} className="p-3.5 rounded border border-cyber-mint/20 bg-cyber-mint/5 flex items-center justify-between text-left">
                          <div>
                            <span className="text-[8px] font-tech text-cyber-mint bg-cyber-mint/10 border border-cyber-mint/20 px-1 py-0.5 rounded uppercase">
                              RESOLVED_SUCCESS
                            </span>
                            <h4 className="text-xs font-bold text-cyber-text-bright mt-1">{quest.title}</h4>
                            <p className="text-[10px] font-tech text-cyber-text-dim mt-0.5">UNLOCKED: RELEASED SECURED STAKE</p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-xs font-display text-cyber-mint">+{stakeRecord?.amountStaked} STK</p>
                            <p className="text-xs font-display text-cyber-amber">+{quest.rewardCreditsOnSuccess} CRD</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Failed/Forfeited Quests Archive */}
              <div className="tactile-panel border-cyber-border rounded-xl p-6 bg-cyber-panel/20 flex flex-col min-h-[250px]">
                <h3 className="text-sm font-tech text-rose-400 tracking-wider uppercase border-b border-cyber-border/40 pb-3 mb-4 flex items-center gap-2">
                  <XCircle className="w-4 h-4 text-rose-500" />
                  FORFEITED_STAKES_RECORD
                </h3>
                {failedChallenges.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center py-10 text-center text-xs font-tech text-cyber-text-dim">
                    NO LOSSES REPORTED. PERFECT STREAK ACTIVE.
                  </div>
                ) : (
                  <div className="space-y-3 overflow-y-auto max-h-[300px]">
                    {failedChallenges.map(quest => {
                      const stakeRecord = forfeitedStakes.find(s => s.challengeId === quest.id);
                      return (
                        <div key={quest.id} className="p-3.5 rounded border border-rose-500/20 bg-rose-950/5 flex items-center justify-between text-left">
                          <div>
                            <span className="text-[8px] font-tech text-rose-400 bg-rose-950/20 border border-rose-900/40 px-1 py-0.5 rounded uppercase">
                              RESOLVED_FORFEIT
                            </span>
                            <h4 className="text-xs font-bold text-cyber-text-bright mt-1">{quest.title}</h4>
                            <p className="text-[10px] font-tech text-rose-400/80 mt-0.5">VAULT SEALED: STAKE FORFEITED</p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-xs font-display text-rose-400">-${stakeRecord?.amountStaked} STK</p>
                            <p className="text-[10px] font-tech text-cyber-text-dim">0 CRD EARNED</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

            </div>
          </div>
        )}
      </div>

      {/* Confirmation Join Modal Overlay */}
      {selectedChallenge && (
        <JoinModal 
          challenge={selectedChallenge} 
          onClose={() => setSelectedChallenge(null)}
          onConfirm={handleJoinChallenge}
          loading={simulating}
        />
      )}

      {/* Mock QR Scanner Modal Overlay */}
      {activeQRChallenge && (
        <MockQRScanner
          quest={activeQRChallenge}
          onClose={() => setActiveQRChallenge(null)}
          onScanSuccess={handleSubmitProof}
        />
      )}

      {/* Confirmation Redeem Perk Modal Overlay */}
      {selectedPerk && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-cyber-bg/85 backdrop-blur-sm scanlines">
          <div className="tactile-panel border-cyber-border rounded-xl max-w-md w-full bg-cyber-panel p-6 shadow-2xl relative animate-scale-up overflow-hidden">
            <div className="absolute inset-0 grid-mesh opacity-10 pointer-events-none" />

            {/* LEDs */}
            <div className="absolute top-2 left-2 w-2 h-2 rounded-full bg-cyber-amber animate-pulse" />
            <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-cyber-border" />

            {/* Close */}
            <button 
              onClick={() => setSelectedPerk(null)}
              disabled={simulating}
              className="absolute top-4 right-4 text-cyber-text-dim hover:text-cyber-text-bright border border-cyber-border/40 hover:border-cyber-border rounded p-1 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Header */}
            <div className="text-left space-y-2 border-b border-cyber-border/40 pb-4 pr-8">
              <span className="text-[10px] font-tech text-cyber-amber tracking-wider bg-cyber-amber/10 border border-cyber-amber/30 px-2.5 py-0.5 rounded uppercase">
                REDEEM_PERK_AUTH_REQUEST
              </span>
              <h3 className="text-lg font-bold text-cyber-text-bright mt-2">
                Redeem: {selectedPerk.title}
              </h3>
            </div>

            {/* Content */}
            <div className="py-5 space-y-5 text-left">
              <p className="text-xs text-cyber-text-dim leading-relaxed">
                {selectedPerk.description}
              </p>

              {/* Cost Indicator Card */}
              <div className="tactile-panel border-cyber-amber/30 rounded-lg p-3 bg-cyber-amber/5 flex items-center gap-3">
                <div className="p-2 bg-cyber-amber/10 rounded border border-cyber-amber/30 text-cyber-amber">
                  <Gift className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[9px] font-tech text-cyber-text-dim uppercase">TOTAL REDEMPTION CHARGE</p>
                  <p className="text-base font-display text-cyber-amber tracking-wider">{selectedPerk.creditCost} Reward Credits</p>
                </div>
              </div>

              {/* Warning clause */}
              <div className="p-3 bg-cyber-bg border border-cyber-border/60 text-[10px] text-cyber-text-dim leading-relaxed flex gap-2 items-start">
                <ShieldAlert className="w-4 h-4 text-cyber-amber shrink-0 mt-0.5" />
                <span>
                  Confirming this transaction will immediately deduct <span className="text-cyber-text-bright">{selectedPerk.creditCost} CRD</span> from your Reward balance. This operation is non-reversible.
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-cyber-border/40">
              <button 
                onClick={() => setSelectedPerk(null)}
                disabled={simulating}
                className="px-4 py-2 border border-cyber-border rounded font-tech text-xs uppercase tracking-wider text-cyber-text-dim hover:text-cyber-text-bright hover:border-cyber-border transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button 
                onClick={() => handleRedeemPerk(selectedPerk.id)}
                disabled={simulating}
                className="px-5 py-2 border border-cyber-mint bg-cyber-mint/10 hover:bg-cyber-mint/20 text-cyber-mint rounded font-tech text-xs font-bold uppercase tracking-wider transition-all duration-200 shadow-[0_0_15px_rgba(0,255,102,0.1)] flex items-center gap-1.5 cursor-pointer"
              >
                <Ticket className="w-3.5 h-3.5" /> Confirm Redeem
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
