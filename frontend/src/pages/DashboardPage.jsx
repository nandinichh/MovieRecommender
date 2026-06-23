import React from 'react';
import WatchDashboard from '../components/Dashboard/WatchDashboard';

export default function DashboardPage() {
  return (
    <div style={{ padding: '2rem 0' }}>
      <div style={{ marginBottom: '1.75rem' }}>
        <h1 className="page-title">Your Stats</h1>
        <p className="page-subtitle">A visual breakdown of your watching habits</p>
      </div>
      <WatchDashboard />
    </div>
  );
}
