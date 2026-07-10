import React, { useState } from 'react';
import { Terminal, Calendar, Search, Filter } from 'lucide-react';

export default function AuditLog({ logs, student }) {
  const [filterType, setFilterType] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredLogs = logs.filter(log => {
    // Filter by type
    if (filterType !== 'all' && log.type !== filterType) return false;
    
    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const matchNote = log.note.toLowerCase().includes(query);
      const matchType = log.type.toLowerCase().includes(query);
      const matchSubtype = log.subtype.toLowerCase().includes(query);
      return matchNote || matchType || matchSubtype;
    }
    
    return true;
  });

  const getLogTypeStyles = (log) => {
    switch (log.type) {
      case 'transaction':
        if (log.subtype === 'return' || log.subtype === 'credit_earned') {
          return {
            badge: 'TX_GAIN',
            class: 'text-cyber-mint border-cyber-mint/20 bg-cyber-mint/5',
            symbol: '+'
          };
        } else if (log.subtype === 'forfeited') {
          return {
            badge: 'TX_FORFEIT',
            class: 'text-rose-400 border-rose-400/20 bg-rose-400/5',
            symbol: '-'
          };
        } else {
          return {
            badge: 'TX_STAKE',
            class: 'text-rose-400 border-rose-400/20 bg-rose-400/5',
            symbol: '-'
          };
        }
      case 'submission':
        return {
          badge: `SUB_${log.subtype.toUpperCase()}`,
          class: log.subtype === 'approved' 
            ? 'text-cyan-400 border-cyan-400/30 bg-cyan-400/5' 
            : log.subtype === 'rejected'
              ? 'text-rose-400 border-rose-400/20 bg-rose-400/5'
              : 'text-cyber-amber border-cyber-amber/20 bg-cyber-amber/5',
          symbol: ''
        };
      case 'redemption':
        return {
          badge: 'STORE_REDEMPTION',
          class: 'text-cyber-amber border-cyber-amber/20 bg-cyber-amber/5',
          symbol: '-'
        };
      default:
        return {
          badge: 'SYSTEM_EVENT',
          class: 'text-slate-400 border-slate-400/20 bg-slate-400/5',
          symbol: ''
        };
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    }).toUpperCase();
  };

  return (
    <div className="tactile-panel border-cyber-border rounded-xl p-6 bg-cyber-panel/40 text-left space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-cyber-border/40 gap-4">
        <h3 className="text-sm font-tech text-cyber-text-bright tracking-wider uppercase flex items-center gap-2">
          <Terminal className="w-5 h-5 text-cyber-mint animate-pulse" />
          SYSTEM_CHRONOLOGICAL_AUDIT_LOG
        </h3>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-tech text-cyber-text-dim uppercase">FILTER_STUDENT:</span>
          <select className="bg-cyber-bg border border-cyber-border text-cyber-text-bright rounded px-2 py-1 text-xs font-tech focus:border-cyber-mint focus:outline-none">
            <option value="all">ALL RESIDENTS</option>
            <option value="demo-student-1">{student.name.toUpperCase()}</option>
          </select>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-4">
        {/* Search */}
        <div className="flex-1 relative">
          <Search className="w-4 h-4 text-cyber-text-dim absolute left-3 top-2.5" />
          <input 
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search logs by keyword..."
            className="w-full bg-cyber-bg border border-cyber-border text-cyber-text-bright rounded pl-9 pr-3 py-2 text-xs focus:border-cyber-mint focus:outline-none font-tech"
          />
        </div>

        {/* Type select */}
        <div className="flex items-center gap-2 shrink-0">
          <Filter className="w-4 h-4 text-cyber-text-dim" />
          <select 
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="bg-cyber-bg border border-cyber-border text-cyber-text-bright rounded px-3 py-2 text-xs font-tech focus:border-cyber-mint focus:outline-none"
          >
            <option value="all">ALL LOGS</option>
            <option value="transaction">WALLETS ONLY</option>
            <option value="submission">SUBMISSIONS ONLY</option>
            <option value="redemption">REDEMPTIONS ONLY</option>
          </select>
        </div>
      </div>

      {/* Logs Ledger */}
      {filteredLogs.length === 0 ? (
        <div className="py-12 border border-cyber-border/30 rounded-lg text-center grid-mesh p-6">
          <p className="text-xs font-tech text-cyber-text-dim uppercase tracking-widest">
            NO AUDIT RECORDS MATCHING SELECTION
          </p>
        </div>
      ) : (
        <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
          {filteredLogs.map((log) => {
            const style = getLogTypeStyles(log);
            const isCredits = log.subtype === 'credit_earned' || log.subtype === 'credit_spent' || log.type === 'redemption';
            
            return (
              <div 
                key={log.id} 
                className="flex items-center justify-between p-3.5 rounded border border-cyber-border bg-cyber-card/40 hover:bg-cyber-card/60 transition-all duration-200"
              >
                {/* Left side details */}
                <div className="flex items-start gap-3.5 text-left overflow-hidden">
                  <div className="pt-0.5">
                    <Calendar className="w-4 h-4 text-cyber-text-dim" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-cyber-text-bright tracking-tight">
                      {log.note}
                    </p>
                    <p className="text-[10px] font-tech text-cyber-text-dim mt-0.5">
                      {formatDate(log.timestamp)}
                    </p>
                  </div>
                </div>

                {/* Right side amount / type */}
                <div className="text-right shrink-0">
                  {log.amount !== null && (
                    <p className={`text-sm font-display tracking-wider ${style.class.split(' ')[0]}`}>
                      {style.symbol}{log.amount} {isCredits ? 'CRD' : 'STK'}
                    </p>
                  )}
                  <span className={`inline-block text-[8px] font-tech px-1.5 py-0.5 rounded border mt-1 ${style.class}`}>
                    {style.badge}
                  </span>
                </div>

              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
