import { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import ExplorePage from './pages/ExplorePage';
import ProfileSkillsPage from './pages/ProfileSkillsPage';
import SessionsPage from './pages/SessionsPage';
import LedgerPage from './pages/LedgerPage';
import CoordinatorPage from './pages/CoordinatorPage';

function AppShell() {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    if (!loading && user && activeTab === 'auth') {
      setActiveTab('explore');
    }
    if (!loading && !user && ['profile', 'sessions', 'ledger', 'coordinator'].includes(activeTab)) {
      setActiveTab('auth');
    }
  }, [user, loading, activeTab]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Loading SkillLedger...
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar activeTab={activeTab} onNavigate={setActiveTab} />
      <main className="flex-1">
        {activeTab === 'overview' && <LandingPage onNavigate={setActiveTab} />}
        {activeTab === 'auth' && <AuthPage onSuccess={() => setActiveTab('explore')} />}
        {activeTab === 'explore' && (
          <ExplorePage
            onRequireAuth={() => setActiveTab('auth')}
            onBooked={() => setActiveTab('sessions')}
          />
        )}
        {activeTab === 'profile' && user && <ProfileSkillsPage />}
        {activeTab === 'sessions' && user && <SessionsPage />}
        {activeTab === 'ledger' && user && <LedgerPage />}
        {activeTab === 'coordinator' && user?.role === 'coordinator' && <CoordinatorPage />}
      </main>
      <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500">
        SkillLedger — Trust-First Skill Exchange Platform · React + Vite + Tailwind CSS · Express
        MVC + Service Layer · MongoDB/Mongoose · JWT + bcrypt
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
