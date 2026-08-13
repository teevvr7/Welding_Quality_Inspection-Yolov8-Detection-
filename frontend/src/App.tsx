import React, { useState } from 'react';
import { Navbar } from './components/layout/Navbar';
import { Sidebar, NavTab } from './components/layout/Sidebar';
import { Dashboard } from './pages/Dashboard';
import { Inspection } from './pages/Inspection';
import { LiveInspection } from './pages/LiveInspection';
import { History } from './pages/History';
import { System } from './pages/System';

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');

  return (
    <div className="min-h-screen bg-industrial-950 text-industrial-100 flex flex-col font-sans selection:bg-emerald-600 selection:text-white">
      {/* Top Industrial Navbar */}
      <Navbar />

      {/* Main Container */}
      <div className="flex-1 flex flex-col md:flex-row">
        {/* Navigation Sidebar */}
        <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />

        {/* Dynamic Page Viewport */}
        <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-y-auto max-w-7xl mx-auto w-full">
          {activeTab === 'dashboard' && <Dashboard onNavigate={setActiveTab} />}
          {activeTab === 'inspection' && <Inspection />}
          {activeTab === 'live' && <LiveInspection />}
          {activeTab === 'history' && <History />}
          {activeTab === 'system' && <System />}
        </main>
      </div>
    </div>
  );
}

export default App;
