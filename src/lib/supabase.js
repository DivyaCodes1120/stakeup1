// Mock Supabase Client mimicking Supabase Realtime subscriptions using native WebSockets
export const createClient = (supabaseUrl, supabaseKey) => {
  return {
    channel: (channelName) => {
      let ws = null;
      let onCallback = null;
      let targetRollNumber = null;

      const channelObj = {
        on: (eventType, filterConfig, callback) => {
          if (eventType === 'postgres_changes') {
            onCallback = callback;
            // Parse filter config for student roll number: rollNumber=eq.21A91A0501
            const filterStr = filterConfig.filter;
            if (filterStr && filterStr.includes('rollNumber=eq.')) {
              targetRollNumber = filterStr.split('rollNumber=eq.')[1];
            }
          }
          return channelObj;
        },
        subscribe: () => {
          const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
          const wsUrl = `${protocol}//${window.location.hostname}:3001`;
          
          ws = new WebSocket(wsUrl);
          
          ws.onopen = () => {
            console.log(`[Supabase Realtime Mock] Connected to server WebSocket. Subscribing...`);
            if (targetRollNumber) {
              ws.send(JSON.stringify({
                type: 'subscribe',
                rollNumber: targetRollNumber
              }));
            }
          };
          
          ws.onmessage = (event) => {
            try {
              const data = JSON.parse(event.data);
              if (data.type === 'balance_update' && onCallback) {
                console.log('[Supabase Realtime Mock] Broadcast UPDATE received:', data);
                onCallback({
                  new: {
                    mockMoneyBalance: data.mockMoneyBalance,
                    rewardCreditsBalance: data.rewardCreditsBalance
                  }
                });
              }
            } catch (err) {
              console.error('[Supabase Realtime Mock] Error parsing socket data:', err);
            }
          };

          ws.onerror = (err) => {
            console.warn('[Supabase Realtime Mock] Socket error:', err);
          };

          ws.onclose = () => {
            console.log('[Supabase Realtime Mock] Connection closed.');
          };

          return {
            unsubscribe: () => {
              if (ws) ws.close();
            }
          };
        }
      };

      return channelObj;
    }
  };
};

export const supabase = createClient('https://mock-supabase.co', 'mock-anon-key');
