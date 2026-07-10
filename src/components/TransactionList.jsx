import React from 'react';
import { ArrowDownRight, ArrowUpRight, Inbox, HelpCircle } from 'lucide-react';

export default function TransactionList({ transactions }) {
  
  const getTxTypeConfig = (type) => {
    switch (type) {
      case 'stake':
        return {
          label: 'STAKE SECURED',
          colorClass: 'text-rose-400 border-rose-400/20 bg-rose-400/5',
          prefix: '-',
          suffix: ' STK',
          icon: <ArrowDownRight className="w-4 h-4 text-rose-400" />
        };
      case 'return':
        return {
          label: 'STAKE RETURNED',
          colorClass: 'text-cyber-mint border-cyber-mint/20 bg-cyber-mint/5',
          prefix: '+',
          suffix: ' STK',
          icon: <ArrowUpRight className="w-4 h-4 text-cyber-mint" />
        };
      case 'credit_earned':
        return {
          label: 'REWARD EARNED',
          colorClass: 'text-cyber-amber border-cyber-amber/20 bg-cyber-amber/5',
          prefix: '+',
          suffix: ' CRD',
          icon: <ArrowUpRight className="w-4 h-4 text-cyber-amber" />
        };
      case 'credit_spent':
        return {
          label: 'CREDIT REDEEMED',
          colorClass: 'text-amber-500 border-amber-500/20 bg-amber-500/5',
          prefix: '-',
          suffix: ' CRD',
          icon: <ArrowDownRight className="w-4 h-4 text-amber-500" />
        };
      default:
        return {
          label: 'SYSTEM LOG',
          colorClass: 'text-cyber-text-dim border-cyber-border bg-cyber-panel',
          prefix: '',
          suffix: '',
          icon: <HelpCircle className="w-4 h-4 text-cyber-text-dim" />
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
    <div className="tactile-panel border-cyber-border rounded-xl p-6 bg-cyber-panel/40 flex flex-col min-h-[350px]">
      {/* Panel Header */}
      <div className="flex items-center justify-between pb-4 border-b border-cyber-border/40 mb-4">
        <h3 className="text-sm font-tech text-cyber-text-bright tracking-wider uppercase flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-cyber-mint animate-pulse" />
          LEDGER_TRANSACTION_LOG
        </h3>
        <span className="text-[10px] font-tech text-cyber-text-dim">
          TOTAL_RECORDS: {transactions.length}
        </span>
      </div>

      {/* Transaction Records List */}
      {transactions.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-12 text-center grid-mesh rounded-lg border border-cyber-border/30">
          <div className="p-4 rounded-full bg-cyber-card border border-cyber-border mb-4 text-cyber-text-dim">
            <Inbox className="w-8 h-8" />
          </div>
          <h4 className="text-sm font-tech text-cyber-text-bright tracking-widest uppercase">
            NO LOG DATA DETECTED
          </h4>
          <p className="text-xs text-cyber-text-dim mt-2 max-w-[280px]">
            Wallet transaction ledger is empty. Complete challenges or redeem credits to begin populating transactions.
          </p>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto space-y-3 max-h-[350px] pr-1">
          {transactions.map((tx) => {
            const config = getTxTypeConfig(tx.type);
            return (
              <div 
                key={tx.id} 
                className="flex items-center justify-between p-3.5 rounded-lg border border-cyber-border bg-cyber-card/60 hover:bg-cyber-card hover:border-cyber-border/80 transition-all duration-200"
              >
                <div className="flex items-center gap-3.5">
                  {/* Icon Indicator */}
                  <div className={`p-2 rounded border ${config.colorClass.split(' ')[1]}`}>
                    {config.icon}
                  </div>
                  
                  {/* Note and Timestamp */}
                  <div className="text-left">
                    <p className="text-xs font-semibold text-cyber-text-bright tracking-tight">
                      {tx.note || 'Unspecified transaction'}
                    </p>
                    <p className="text-[10px] font-tech text-cyber-text-dim mt-0.5">
                      {formatDate(tx.timestamp)}
                    </p>
                  </div>
                </div>

                {/* Amount and Type Badge */}
                <div className="text-right">
                  <p className={`text-lg font-display tracking-wide ${config.colorClass.split(' ')[0]}`}>
                    {config.prefix}{tx.amount.toLocaleString()}{config.suffix}
                  </p>
                  <span className={`inline-block text-[9px] font-tech px-1.5 py-0.5 rounded border mt-1 ${config.colorClass}`}>
                    {config.label}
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
