import React, { useState, useEffect } from 'react';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import CanteenPOS from './components/CanteenPOS';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('stakeup_token');
    const storedUser = localStorage.getItem('stakeup_user');
    if (token && storedUser) {
      setUser(JSON.parse(storedUser));
    }
    setLoading(false);
  }, []);

  const handleLoginSuccess = (profile) => {
    setUser(profile);
  };

  const handleLogout = () => {
    localStorage.removeItem('stakeup_token');
    localStorage.removeItem('stakeup_user');
    setUser(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-cyber-bg text-cyber-mint uppercase font-tech text-xs tracking-widest">
        Booting node access...
      </div>
    );
  }

  if (!user) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  if (user.role === 'staff') {
    return <CanteenPOS onLogout={handleLogout} />;
  }

  return <Dashboard user={user} onLogout={handleLogout} />;
}

export default App;
