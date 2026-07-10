import React, { useState } from 'react';
import { ShieldCheck, ShieldAlert, Calendar, Check, X, FileImage, User, Flag, CheckCircle } from 'lucide-react';

export default function FacultyQueue({ submissions, challenges, onResolveSubmission }) {
  const [viewMode, setViewMode] = useState('pending'); // 'pending' | 'resolved'
  const [flaggingNote, setFlaggingNote] = useState('');
  const [flaggingSubId, setFlaggingSubId] = useState(null);
  const [flaggedSubs, setFlaggedSubs] = useState({}); // subId -> boolean

  // Filter pending manual/photo submissions
  const pendingSubmissions = submissions.filter(s => s.status === 'pending');

  // Filter approved submissions (solved checkbox or verified)
  const resolvedSubmissions = submissions.filter(s => s.status === 'approved');

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).toUpperCase();
  };

  const handleFlagClick = (subId) => {
    setFlaggingSubId(subId);
    setFlaggingNote('');
  };

  const handleFlagConfirm = async () => {
    if (!flaggingSubId) return;
    try {
      const token = localStorage.getItem('stakeup_token');
      const res = await fetch('/api/submissions/flag', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          submissionId: flaggingSubId,
          note: flaggingNote || 'Flagged for manual review.'
        })
      });
      if (res.ok) {
        setFlaggedSubs(prev => ({ ...prev, [flaggingSubId]: true }));
        alert('Quest flagged for review. An entry has been logged in the student\'s Activity Log.');
      } else {
        alert('Failed to flag quest.');
      }
    } catch (err) {
      console.error(err);
      alert('Error flagging quest.');
    } finally {
      setFlaggingSubId(null);
    }
  };

  return (
    <div className="tactile-panel border-cyber-border rounded-xl p-6 bg-cyber-panel/40 flex flex-col min-h-[450px]">
      {/* Header and Mode Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-cyber-border/40 mb-6 gap-4 text-left">
        <h3 className="text-sm font-tech text-cyber-text-bright tracking-wider uppercase flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-cyber-mint animate-pulse" />
          FACULTY_DECK_QUEUE
        </h3>
        
        {/* Toggle selectors */}
        <div className="flex bg-cyber-card border border-cyber-border rounded p-0.5 self-start sm:self-auto">
          <button
            onClick={() => setViewMode('pending')}
            className={`px-3 py-1 text-[10px] font-tech font-bold uppercase rounded tracking-wider transition-all cursor-pointer ${
              viewMode === 'pending'
                ? 'bg-cyber-mint/20 text-cyber-mint border border-cyber-mint/30'
                : 'text-cyber-text-dim hover:text-cyber-text-bright'
            }`}
          >
            Pending Verification ({pendingSubmissions.length})
          </button>
          <button
            onClick={() => setViewMode('resolved')}
            className={`px-3 py-1 text-[10px] font-tech font-bold uppercase rounded tracking-wider transition-all cursor-pointer ${
              viewMode === 'resolved'
                ? 'bg-cyber-mint/20 text-cyber-mint border border-cyber-mint/30'
                : 'text-cyber-text-dim hover:text-cyber-text-bright'
            }`}
          >
            Resolved Quests Log ({resolvedSubmissions.length})
          </button>
        </div>
      </div>

      {/* PENDING VIEW */}
      {viewMode === 'pending' && (
        pendingSubmissions.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center py-20 text-center grid-mesh rounded-lg border border-cyber-border/30 p-6">
            <ShieldCheck className="w-12 h-12 text-cyber-mint/40 mb-4 animate-pulse" />
            <h4 className="text-sm font-tech text-cyber-text-bright tracking-widest uppercase">
              QUEUE STATUS: SECURED
            </h4>
            <p className="text-xs text-cyber-text-dim mt-2 max-w-sm">
              All proof-of-work uploads have been resolved. No pending verifications require manual faculty intervention.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {pendingSubmissions.map((sub) => {
              const challenge = challenges.find(c => c.id === sub.challengeId);
              return (
                <div 
                  key={sub.id}
                  className="tactile-panel border-cyber-border rounded-lg p-5 bg-cyber-card/30 flex flex-col md:flex-row md:items-center gap-6 justify-between hover:border-cyber-border/80 transition-all duration-200"
                >
                  <div className="space-y-3 flex-1 text-left w-full">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[9px] font-tech text-cyber-mint bg-cyber-mint/10 border border-cyber-mint/30 px-2 py-0.5 rounded uppercase flex items-center gap-1">
                        <User className="w-3.5 h-3.5" /> {sub.studentName || sub.studentId}
                      </span>
                      <span className="text-[9px] font-tech text-cyber-text-dim bg-cyber-panel border border-cyber-border/40 px-2 py-0.5 rounded uppercase flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" /> Submitted: {formatDate(sub.submittedAt)}
                      </span>
                    </div>

                    <div>
                      <h4 className="text-base font-bold text-cyber-text-bright tracking-tight">
                        {challenge ? challenge.title : 'Unknown Quest'}
                      </h4>
                      <p className="text-xs text-cyber-text-dim mt-1.5 leading-relaxed max-w-xl text-left">
                        {challenge ? challenge.description : ''}
                      </p>
                    </div>

                    {/* Proof File / Image Display */}
                    <div className="flex items-center gap-3 p-3 bg-cyber-panel/60 border border-cyber-border/40 rounded-lg">
                      <div className="p-2 bg-cyber-mint/10 border border-cyber-mint/30 rounded text-cyber-mint">
                        <FileImage className="w-6 h-6" />
                      </div>
                      <div className="overflow-hidden text-left">
                        {sub.proofData && (sub.proofData.startsWith('/uploads/') || sub.proofData.startsWith('data:')) ? (
                          <div className="space-y-2">
                            <p className="text-[10px] font-tech text-cyber-text-bright uppercase">SCREENSHOT_PROOF_CAPTURED</p>
                            <img src={sub.proofData} className="w-24 h-24 object-cover border border-cyber-border rounded hover:scale-150 transition-transform cursor-pointer" alt="proof" />
                          </div>
                        ) : (
                          <>
                            <p className="text-xs font-semibold text-cyber-text-bright truncate">{sub.proofData}</p>
                            <p className="text-[10px] font-tech text-cyber-text-dim uppercase mt-0.5">PROOF LOG READOUT</p>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex sm:flex-row md:flex-col gap-3 justify-end shrink-0 w-full md:w-auto border-t md:border-t-0 border-cyber-border/20 pt-4 md:pt-0">
                    <button 
                      onClick={() => onResolveSubmission(sub.id, 'approve')}
                      className="w-full md:w-36 py-2 border-2 border-cyber-mint hover:bg-cyber-mint/10 text-cyber-mint rounded font-tech text-xs font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5 shadow-[0_0_10px_rgba(0,255,102,0.1)]"
                    >
                      <Check className="w-4 h-4" /> Approve & Payout
                    </button>
                    
                    <button 
                      onClick={() => onResolveSubmission(sub.id, 'reject')}
                      className="w-full md:w-36 py-2 border-2 border-rose-500 hover:bg-rose-500/10 text-rose-400 rounded font-tech text-xs font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <X className="w-4 h-4" /> Reject & Forfeit
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* RESOLVED LOG VIEW (FACULTY EYEBALL / FLAG REVIEW) */}
      {viewMode === 'resolved' && (
        resolvedSubmissions.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center py-20 text-center grid-mesh rounded-lg border border-cyber-border/30 p-6">
            <CheckCircle className="w-12 h-12 text-cyber-text-dim/40 mb-4 animate-pulse" />
            <h4 className="text-sm font-tech text-cyber-text-bright tracking-widest uppercase">
              NO RESOLVED LOGS
            </h4>
            <p className="text-xs text-cyber-text-dim mt-2 max-w-sm">
              Completed student challenges list is empty. Approved self-reports or synced API quests will show up here.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {resolvedSubmissions.map((sub) => {
              const challenge = challenges.find(c => c.id === sub.challengeId);
              const isFlagged = !!flaggedSubs[sub.id];

              return (
                <div 
                  key={sub.id}
                  className="tactile-panel border-cyber-border rounded-lg p-5 bg-cyber-card/30 flex flex-col md:flex-row md:items-center gap-6 justify-between hover:border-cyber-border/85 transition-all duration-200"
                >
                  <div className="space-y-3 flex-1 text-left w-full">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[9px] font-tech text-cyber-mint bg-cyber-mint/10 border border-cyber-mint/30 px-2 py-0.5 rounded uppercase flex items-center gap-1">
                        <User className="w-3.5 h-3.5" /> {sub.studentName || sub.studentId}
                      </span>
                      <span className="text-[9px] font-tech text-cyber-text-dim bg-cyber-panel border border-cyber-border/40 px-2 py-0.5 rounded uppercase flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" /> Approved on: {formatDate(sub.submittedAt)}
                      </span>
                      {isFlagged && (
                        <span className="text-[9px] font-tech text-rose-400 bg-rose-950/20 border border-rose-900/40 px-2 py-0.5 rounded uppercase flex items-center gap-1 animate-pulse">
                          <Flag className="w-3 h-3 text-rose-500 fill-rose-500" /> Flagged
                        </span>
                      )}
                    </div>

                    <div>
                      <h4 className="text-base font-bold text-cyber-text-bright tracking-tight">
                        {challenge ? challenge.title : 'Unknown Quest'}
                      </h4>
                      <p className="text-xs text-cyber-text-dim mt-1.5 leading-relaxed max-w-xl text-left">
                        {challenge ? challenge.description : ''}
                      </p>
                    </div>

                    {/* Screenshot thumbnail eyeballing */}
                    <div className="flex items-center gap-3 p-3 bg-cyber-panel/60 border border-cyber-border/40 rounded-lg">
                      {sub.proofData && (sub.proofData.startsWith('/uploads/') || sub.proofData.startsWith('data:')) ? (
                        <div className="flex gap-4 items-center">
                          <img src={sub.proofData} className="w-16 h-16 object-cover border border-cyber-border rounded hover:scale-250 hover:z-20 transition-transform cursor-zoom-in" alt="screenshot proof thumbnail" />
                          <div className="text-left">
                            <p className="text-[10px] font-tech text-cyber-text-bright uppercase">SCREENSHOT_ATTACHED</p>
                            <p className="text-[9px] font-tech text-cyber-text-dim mt-0.5">CLICK IMAGE TO ZOOM INSPECTION</p>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-cyber-text-dim italic font-mono">Self-Report solver checkbox (no attachment proof provided)</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Flag action */}
                  <div className="shrink-0 w-full md:w-auto self-end md:self-center">
                    {!isFlagged ? (
                      <button 
                        onClick={() => handleFlagClick(sub.id)}
                        className="w-full md:w-36 py-2 border border-rose-500/50 hover:bg-rose-500/10 text-rose-400 rounded font-tech text-xs uppercase tracking-wider transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <Flag className="w-3.5 h-3.5 text-rose-400" /> Flag for Review
                      </button>
                    ) : (
                      <span className="text-xs font-tech text-rose-400 uppercase italic">Flag Logged</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* Flagging modal overlay */}
      {flaggingSubId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-cyber-bg/85 backdrop-blur-sm scanlines">
          <div className="tactile-panel border-rose-500/50 rounded-xl max-w-md w-full bg-cyber-panel p-6 shadow-2xl relative animate-scale-up overflow-hidden">
            <h3 className="text-base font-bold text-rose-400 flex items-center gap-2 border-b border-cyber-border/40 pb-3 mb-4">
              <Flag className="w-4 h-4 text-rose-500 fill-rose-500 animate-pulse" />
              FLAG SUBMISSION FOR REVIEW
            </h3>
            
            <p className="text-xs text-cyber-text-dim mb-4 leading-relaxed text-left">
              Flagging this quest writes an entry directly into the student's Activity Log. This provides a formal audit trail for manual review without automatically locking accounts.
            </p>

            <textarea
              className="w-full bg-cyber-bg border border-cyber-border/80 focus:border-rose-500/60 rounded p-2 text-xs font-tech text-cyber-text-bright focus:outline-none mb-5"
              placeholder="Enter audit review reason..."
              rows={3}
              value={flaggingNote}
              onChange={(e) => setFlaggingNote(e.target.value)}
            />

            <div className="flex items-center justify-end gap-3">
              <button 
                onClick={() => setFlaggingSubId(null)}
                className="px-4 py-2 border border-cyber-border rounded font-tech text-xs uppercase text-cyber-text-dim hover:text-cyber-text-bright transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button 
                onClick={handleFlagConfirm}
                className="px-4 py-2 bg-rose-950/20 border border-rose-500 hover:bg-rose-500/10 text-rose-400 rounded font-tech text-xs uppercase tracking-wider cursor-pointer"
              >
                Confirm Flag
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
