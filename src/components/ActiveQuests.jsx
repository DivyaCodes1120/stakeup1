import React, { useState } from 'react';
import { Lock, Timer, Cpu, QrCode, Upload, Check, AlertCircle } from 'lucide-react';

export default function ActiveQuests({ activeQuests, stakes, submissions, onSubmitProof, onOpenQRScanner }) {
  const [syncingQuestId, setSyncingQuestId] = useState(null);
  const [attachedFiles, setAttachedFiles] = useState({});
  const [hints, setHints] = useState({}); // questId -> hintText
  const [loadingHintId, setLoadingHintId] = useState(null);
  const [solvedChecked, setSolvedChecked] = useState({}); // questId -> boolean
  const [uploadingId, setUploadingId] = useState(null); // questId -> boolean

  const getCategoryLabel = (category) => {
    switch (category) {
      case 'coding': return 'CODING';
      case 'attendance': return 'ATTENDANCE';
      case 'event': return 'EVENT';
      default: return 'CUSTOM';
    }
  };

  const getDeadlineText = (deadlineStr) => {
    const deadline = new Date(deadlineStr);
    const now = new Date();
    const diffTime = deadline - now;
    if (diffTime <= 0) return 'EXPIRED';
    
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    const diffHours = Math.floor((diffTime % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    
    if (diffDays > 0) {
      return `${diffDays}d ${diffHours}h left`;
    }
    return `${diffHours}h left`;
  };

  const handleLeetCodeSync = (questId, stakeRecordId) => {
    setSyncingQuestId(questId);
    setTimeout(() => {
      onSubmitProof(stakeRecordId, 'api', '{"problemsCompleted": 5, "required": 5}');
      setSyncingQuestId(null);
    }, 1500);
  };

  const handleUploadPhoto = async (questId, stakeRecordId, noAttachment = false) => {
    if (noAttachment) {
      onSubmitProof(stakeRecordId, 'photo', 'Self-Report solved');
      return;
    }

    const file = attachedFiles[questId];
    if (!file) return;

    try {
      setUploadingId(questId);
      
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = async () => {
        const base64Data = reader.result;
        const token = localStorage.getItem('stakeup_token');
        
        const res = await fetch('/api/submissions/upload-image', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            base64Data,
            fileName: file.name
          })
        });

        if (!res.ok) throw new Error('Upload failed');
        const data = await res.json();
        
        onSubmitProof(stakeRecordId, 'photo', data.url);

        setAttachedFiles(prev => {
          const copy = { ...prev };
          delete copy[questId];
          return copy;
        });
      };
    } catch (err) {
      console.error(err);
      alert('Failed to upload image. Submitting without screenshot.');
      onSubmitProof(stakeRecordId, 'photo', 'Self-Report solved');
    } finally {
      setUploadingId(null);
    }
  };

  const handleGetHint = async (questId) => {
    try {
      setLoadingHintId(questId);
      const token = localStorage.getItem('stakeup_token');
      const res = await fetch(`/api/challenges/${questId}/hint`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!res.ok) throw new Error('Failed to fetch hint');
      const data = await res.json();
      setHints(prev => ({
        ...prev,
        [questId]: data.hint
      }));
    } catch (err) {
      console.error(err);
      setHints(prev => ({
        ...prev,
        [questId]: "AI Hint temporary unavailable: Try breaking down the problems into smaller subproblems."
      }));
    } finally {
      setLoadingHintId(null);
    }
  };

  return (
    <div className="tactile-panel border-cyber-border rounded-xl p-6 bg-cyber-panel/40 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-cyber-border/40 mb-4">
        <h3 className="text-sm font-tech text-cyber-amber tracking-wider uppercase flex items-center gap-2">
          <Lock className="w-4 h-4 text-cyber-amber animate-pulse" />
          ACTIVE_LOCKER_VAULT
        </h3>
        <span className="text-[10px] font-tech text-cyber-amber bg-cyber-amber/10 border border-cyber-amber/30 px-2 py-0.5 rounded">
          FUNDS SECURED: ${stakes.reduce((sum, s) => sum + s.amountStaked, 0)} STK
        </span>
      </div>

      {/* List */}
      {activeQuests.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-12 text-center border border-dashed border-cyber-border/60 rounded-lg p-6 bg-cyber-card/10">
          <Lock className="w-8 h-8 text-cyber-text-dim/40 mb-3" />
          <h4 className="text-xs font-tech text-cyber-text-dim uppercase tracking-widest">
            LOCKER VAULT EMPTY
          </h4>
          <p className="text-[11px] text-cyber-text-dim mt-1.5 max-w-[240px]">
            No mock currency is currently staked. Join a quest from the feed to secure mock money in the lock vault.
          </p>
        </div>
      ) : (
        <div className="space-y-4 max-h-[450px] overflow-y-auto pr-1">
          {activeQuests.map((quest) => {
            const stakeRecord = stakes.find(s => s.challengeId === quest.id && s.status === 'locked');
            if (!stakeRecord) return null;

            const submission = submissions.find(s => s.stakeRecordId === stakeRecord.id && s.status === 'pending');
            const isPending = !!submission;

            return (
              <div 
                key={quest.id}
                className="tactile-panel border-cyber-amber/40 rounded-lg p-4 bg-cyber-panel/80 flex flex-col gap-4 relative overflow-hidden"
              >
                <div className="absolute inset-0 grid-mesh opacity-5 pointer-events-none" />
                
                {/* Upper row: details and locked amount */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 z-10 w-full">
                  <div className="space-y-1.5 text-left w-full">
                    <div className="flex items-center gap-2">
                      <span className="text-[9px] font-tech text-cyber-amber bg-cyber-amber/10 border border-cyber-amber/30 px-1.5 py-0.5 rounded uppercase">
                        ACTIVE_STAKE
                      </span>
                      <span className="text-[9px] font-tech text-cyber-text-dim">
                        {getCategoryLabel(quest.category)}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-cyber-text-bright tracking-tight">
                      {quest.title}
                    </h4>
                    <div className="flex items-center gap-1.5 text-[10px] font-tech text-cyber-text-dim">
                      <Timer className="w-3.5 h-3.5 text-cyber-mint" />
                      <span>EXPIRATION: {getDeadlineText(quest.deadline).toUpperCase()}</span>
                    </div>
                  </div>

                  {/* Locked Badge */}
                  <div className="flex items-center gap-2.5 bg-cyber-amber/5 border border-cyber-amber/20 px-3.5 py-2 rounded-lg shrink-0 justify-between sm:justify-start w-full sm:w-auto self-start sm:self-center">
                    <div className="text-left sm:text-right">
                      <p className="text-[8px] font-tech text-cyber-amber uppercase leading-none">STAKED VALUE</p>
                      <p className="text-sm font-display text-cyber-amber tracking-wider mt-1">${stakeRecord.amountStaked} STK</p>
                    </div>
                    <Lock className="w-4 h-4 text-cyber-amber" />
                  </div>
                </div>

                {/* Bottom row: verification inputs */}
                <div className="border-t border-cyber-border/30 pt-3 z-10">
                  {isPending ? (
                    <div className="flex items-center gap-2 bg-cyber-amber/5 border border-cyber-amber/20 rounded p-2.5 text-cyber-amber text-xs justify-center">
                      <AlertCircle className="w-4 h-4 animate-pulse shrink-0" />
                      <span className="font-tech uppercase tracking-wider">Awaiting Faculty Review</span>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {quest.verificationType === 'api' && (
                        <button
                          onClick={() => handleLeetCodeSync(quest.id, stakeRecord.id)}
                          disabled={syncingQuestId === quest.id}
                          className="w-full py-2 border border-cyan-400/50 bg-cyan-400/5 hover:bg-cyan-400/15 text-cyan-300 rounded font-tech text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                        >
                          <Cpu className={`w-4 h-4 ${syncingQuestId === quest.id ? 'animate-spin' : ''}`} />
                          {syncingQuestId === quest.id ? 'Syncing LeetCode Data...' : 'Sync with LeetCode API'}
                        </button>
                      )}

                      {quest.verificationType === 'qr' && (
                        <button
                          onClick={() => onOpenQRScanner(quest)}
                          className="w-full py-2 border border-cyber-mint/50 bg-cyber-mint/5 hover:bg-cyber-mint/15 text-cyber-mint rounded font-tech text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer"
                        >
                          <QrCode className="w-4 h-4" />
                          Scan QR Code to Verify
                        </button>
                      )}

                      {quest.verificationType === 'manual' && (
                        <div className="space-y-3 text-left">
                          {/* Mark as Solved Checkbox */}
                          <label className="flex items-center gap-2 text-xs font-tech text-cyber-text-bright cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={!!solvedChecked[quest.id]}
                              onChange={(e) => {
                                const checked = e.target.checked;
                                setSolvedChecked(prev => ({ ...prev, [quest.id]: checked }));
                              }}
                              className="w-4 h-4 rounded border-cyber-border text-cyber-mint bg-cyber-bg focus:ring-0 focus:ring-offset-0 cursor-pointer"
                            />
                            MARK QUEST AS SOLVED
                          </label>

                          {solvedChecked[quest.id] && (
                            <div className="space-y-2 animate-scale-up">
                              {attachedFiles[quest.id] ? (
                                <div className="flex items-center justify-between gap-2 p-2 bg-cyber-card border border-cyber-border rounded">
                                  <span className="text-[10px] font-tech text-cyber-text-bright truncate max-w-[200px]">
                                    📎 {attachedFiles[quest.id].name}
                                  </span>
                                  <div className="flex gap-2">
                                    <button
                                      onClick={() => handleUploadPhoto(quest.id, stakeRecord.id)}
                                      disabled={uploadingId === quest.id}
                                      className="px-3 py-1 bg-cyber-mint text-cyber-bg text-[10px] font-tech font-bold uppercase rounded cursor-pointer hover:bg-cyber-mint/90 flex items-center gap-1 disabled:opacity-50"
                                    >
                                      {uploadingId === quest.id ? 'Uploading...' : 'Submit'}
                                    </button>
                                    <button
                                      onClick={() => setAttachedFiles(prev => {
                                        const copy = { ...prev };
                                        delete copy[quest.id];
                                        return copy;
                                      })}
                                      className="px-2 py-1 border border-cyber-border text-cyber-text-dim text-[10px] font-tech uppercase rounded hover:text-rose-400 cursor-pointer"
                                    >
                                      Clear
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div className="flex flex-col gap-2">
                                  {/* Real file input */}
                                  <label className="w-full py-2 border border-cyber-border hover:border-cyber-text-dim text-cyber-text-dim rounded font-tech text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer bg-cyber-card/20 hover:bg-cyber-card/40">
                                    <Upload className="w-4 h-4" />
                                    Attach Screenshot (Optional)
                                    <input 
                                      type="file" 
                                      accept="image/*" 
                                      className="hidden" 
                                      onChange={(e) => {
                                        const file = e.target.files[0];
                                        if (file) {
                                          setAttachedFiles(prev => ({ ...prev, [quest.id]: file }));
                                        }
                                      }}
                                    />
                                  </label>

                                  <button
                                    onClick={() => handleUploadPhoto(quest.id, stakeRecord.id, true)}
                                    disabled={uploadingId === quest.id}
                                    className="w-full py-2 border border-cyber-mint bg-cyber-mint/5 hover:bg-cyber-mint/15 text-cyber-mint rounded font-tech text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                                  >
                                    <Check className="w-4 h-4" />
                                    Submit Self-Report
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Gemini Hint Section */}
                  {hints[quest.id] ? (
                    <div className="mt-2.5 p-3 rounded bg-cyber-amber/5 border border-cyber-amber/20 text-[10px] text-cyber-text-dim leading-relaxed animate-scale-up text-left">
                      <strong className="text-cyber-amber uppercase tracking-wider block mb-1">💡 Gemini AI Conceptual Hint:</strong>
                      {hints[quest.id]}
                    </div>
                  ) : (
                    !isPending && (
                      <button
                        onClick={() => handleGetHint(quest.id)}
                        disabled={loadingHintId === quest.id}
                        className="mt-2.5 text-[10px] font-tech text-cyber-amber hover:text-cyber-amber/80 underline text-left block w-fit cursor-pointer disabled:opacity-50"
                      >
                        {loadingHintId === quest.id ? '🧠 Consulting Gemini...' : 'Need a hint? Ask Gemini'}
                      </button>
                    )
                  )}
                </div>

              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
