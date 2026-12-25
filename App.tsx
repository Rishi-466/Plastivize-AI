import React, { useState, useCallback, useEffect, lazy, Suspense } from 'react';
import Home from './components/Home';
import NotFound from './components/NotFound';
import SplashScreen from './components/SplashScreen';
import Landing from './components/Landing';
import ToastContainer from './components/common/Toast';
import LeftPanel from './components/LeftPanel';
import { Logo } from './components/icons/Logo';
import { HamburgerIcon } from './components/icons/FeatureIcons';
import ChatbotWidget from './components/ChatbotWidget';
import { useNavigation } from './contexts/NavigationContext';
import { PATHS, pageOf, applyPageMeta, type View } from './services/pages';
import Loader from './components/common/Loader';
import OfflineNotice from './components/common/OfflineNotice';

// The globe (three.js) and the charts (Recharts) are most of the code: load them only when their screen opens.
const Dashboard = lazy(() => import('./components/Dashboard'));
const Globe = lazy(() => import('./components/Globe'));
// Every other screen but Home, Landing and NotFound too, so the first page downloads only its own code.
const Scanner = lazy(() => import('./components/Scanner'));
const Calculator = lazy(() => import('./components/Calculator'));
const Chatbot = lazy(() => import('./components/Chatbot'));
const About = lazy(() => import('./components/About'));
const Contact = lazy(() => import('./components/Contact'));
const YourData = lazy(() => import('./components/YourData'));
const RecyclingGuide = lazy(() => import('./components/RecyclingGuide'));
const Marketplace = lazy(() => import('./components/Marketplace'));
const MaterialDatabase = lazy(() => import('./components/MaterialDatabase'));

export type { View };

const App: React.FC = () => {
  const [path, setPath] = useState(() => window.location.pathname);
  // The intro animation plays once, on the landing page only; deep links open their screen straight away.
  // Skipped for reduced motion: index.css jumps its fade-out to the end, which left a blank page for 5 s.
  const [showSplash, setShowSplash] = useState(() => pageOf(window.location.pathname) === 'landing'
    && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { setNavigateTo } = useNavigation();
  const view = pageOf(path);

  useEffect(() => {
    if (!showSplash) return;
    const timer = setTimeout(() => setShowSplash(false), 5000);
    return () => clearTimeout(timer);
  }, [showSplash]);

  useEffect(() => {
    const onPop = () => setPath(window.location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => applyPageMeta(path), [path]);

  const navigateTo = useCallback((next: View) => {
    const to = PATHS[next];
    if (to !== window.location.pathname) window.history.pushState(null, '', to);
    setPath(to);
    setIsMobileMenuOpen(false);
    document.querySelector('main')?.scrollTo?.(0, 0);
  }, []);

  useEffect(() => {
    setNavigateTo(() => navigateTo);
  }, [navigateTo, setNavigateTo]);

  const goHome = useCallback(() => navigateTo('home'), [navigateTo]);

  const renderView = () => {
    switch (view) {
      case 'home': return <Home navigateTo={navigateTo} />;
      case 'scanner': return <Scanner navigateTo={navigateTo} onBack={goHome} />;
      case 'dashboard': return <Dashboard onBack={goHome} />;
      case 'calculator': return <Calculator onBack={goHome} />;
      case 'chatbot': return <Chatbot onBack={goHome} />;
      case 'about': return <About onBack={goHome} />;
      case 'contact': return <Contact onBack={goHome} />;
      case 'guide': return <RecyclingGuide onBack={goHome} />;
      case 'marketplace': return <Marketplace onBack={goHome} />;
      case 'database': return <MaterialDatabase onBack={goHome} />;
      case 'data': return <YourData onBack={goHome} />;
      default: return <NotFound navigateTo={navigateTo} />;
    }
  };

  if (showSplash) return <SplashScreen />;

  if (view === 'landing') {
    return (
      <div className="min-h-screen animate-app-fade-in">
        <ToastContainer />
        <OfflineNotice />
        <Landing
          onStart={() => navigateTo('home')}
          onExplore={() => navigateTo('globe')}
          onNavigateToAbout={() => navigateTo('about')}
          onNavigateToContact={() => navigateTo('contact')}
        />
        <ChatbotWidget />
      </div>
    );
  }

  if (view === 'globe') {
    return (
      <div className="h-screen w-screen bg-black animate-app-fade-in">
        <Suspense fallback={<Loader message="Loading…" />}><Globe onBack={goHome} /></Suspense>
        <OfflineNotice />
      </div>
    );
  }

  return (
    <div className="h-screen bg-brand-gray flex relative animate-app-fade-in">
      <ToastContainer />
      <OfflineNotice />

      {isMobileMenuOpen && (
        <div className="fixed inset-0 bg-black/40 z-30 md:hidden" onClick={() => setIsMobileMenuOpen(false)} aria-hidden="true" />
      )}

      <div className={`fixed inset-y-0 left-0 z-40 transform transition-transform duration-300 ease-in-out md:translate-x-0 md:static h-full ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <LeftPanel onClose={() => setIsMobileMenuOpen(false)} navigateTo={navigateTo} current={view} />
      </div>

      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="md:hidden flex-shrink-0 sticky top-0 z-20 bg-white/80 backdrop-blur-sm shadow-sm p-4 flex items-center justify-between">
          <a href={PATHS.home} onClick={e => { e.preventDefault(); navigateTo('home'); }} aria-label="Plastivize home"><Logo className="h-9 w-auto" /></a>
          <button onClick={() => setIsMobileMenuOpen(true)} aria-label="Open menu">
            <HamburgerIcon className="w-7 h-7 text-brand-text" />
          </button>
        </header>

        <main className="flex-grow p-4 sm:p-6 md:p-8 overflow-y-auto">
          <div key={path} className="animate-view-fade-in w-full">
            <Suspense fallback={<Loader message="Loading…" />}>{renderView()}</Suspense>
          </div>
        </main>
      </div>
      {/* The chat screen has its own box; the floating button would cover its Send button on phones. */}
      {view !== 'chatbot' && <ChatbotWidget />}
    </div>
  );
};

export default App;
