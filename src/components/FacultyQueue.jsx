import React from 'react';
import { ShieldCheck, ShieldAlert, Calendar, Check, X, FileImage, User } from 'lucide-react';

export default function FacultyQueue({ submissions, challenges, onResolveSubmission }) {
  
  // Filter only pending submissions
  const pendingSubmissions = submissions.filter(s => s.status === 'pending');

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

  return (
    <div className="tactile-panel border-cyber-border rounded-xl p-6 bg-cyber-panel/40 flex flex-col min-h-[450px]">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-cyber-border/40 mb-6">
        <h3 className="text-sm font-tech text-cyber-text-bright tracking-wider uppercase flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-cyber-mint animate-pulse" />
          FACULTY_VERIFICATION_QUEUE
        </h3>
        <span className="text-[10px] font-tech text-cyber-mint bg-cyber-mint/10 border border-cyber-mint/30 px-2 py-0.5 rounded">
          PENDING_REVIEWS: {pendingSubmissions.length}
        </span>
      </div>

      {/* Main List */}
      {pendingSubmissions.length === 0 ? (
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
                {/* Submission Description */}
                <div className="space-y-3 flex-1 text-left w-full">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[9px] font-tech text-cyber-mint bg-cyber-mint/10 border border-cyber-mint/30 px-2 py-0.5 rounded uppercase flex items-center gap-1">
                      <User className="w-3.5 h-3.5" /> Alex Mercer (Student)
                    </span>
                    <span className="text-[9px] font-tech text-cyber-text-dim bg-cyber-panel border border-cyber-border/40 px-2 py-0.5 rounded uppercase flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" /> Submitted: {formatDate(sub.submittedAt)}
                    </span>
                  </div>

                  <div>
                    <h4 className="text-base font-bold text-cyber-text-bright tracking-tight">
                      {challenge ? challenge.title : 'Unknown Challenge'}
                    </h4>
                    <p className="text-xs text-cyber-text-dim mt-1.5 leading-relaxed max-w-xl text-left">
                      {challenge ? challenge.description : ''}
                    </p>
                  </div>

                  {/* Mock Proof File Display */}
                  <div className="flex items-center gap-3 p-3 bg-cyber-panel/60 border border-cyber-border/40 rounded-lg">
                    <div className="p-2 bg-cyber-mint/10 border border-cyber-mint/30 rounded text-cyber-mint">
                      <FileImage className="w-6 h-6" />
                    </div>
                    <div className="overflow-hidden text-left">
                      <p className="text-xs font-semibold text-cyber-text-bright truncate">
                        {sub.proofData}
                      </p>
                      <p className="text-[10px] font-tech text-cyber-text-dim uppercase mt-0.5">
                        PROOF IMAGE FILE // INSPECTION READY
                      </p>
                    </div>
                  </div>
                </div>

                {/* Approve/Reject Controls */}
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
      )}
    </div>
  );
}
