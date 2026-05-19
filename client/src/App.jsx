import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import RunTonight from './pages/RunTonight';
import MorningReport from './pages/MorningReport';
import SheetSync from './pages/SheetSync';
import LocalProspects from './pages/LocalProspects';
import SettingsPage from './pages/SettingsPage';
import FollowUps from './pages/FollowUps';
import RunLog from './pages/RunLog';

export default function App() {
  return (
    <BrowserRouter>
      <div style={{ minHeight: '100vh', background: '#0D0D0D' }}>
        <Navbar />
        <main style={{ maxWidth: 1100, margin: '0 auto', padding: '32px 24px' }}>
          <Routes>
            <Route path="/" element={<Navigate to="/run" replace />} />
            <Route path="/run" element={<RunTonight />} />
            <Route path="/report" element={<MorningReport />} />
            <Route path="/sync" element={<SheetSync />} />
            <Route path="/prospects" element={<LocalProspects />} />
            <Route path="/followups" element={<FollowUps />} />
            <Route path="/runs" element={<RunLog />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/review" element={<Navigate to="/report" replace />} />
            <Route path="/pipeline" element={<Navigate to="/prospects" replace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
