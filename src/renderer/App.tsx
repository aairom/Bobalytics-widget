import React, { useEffect, useState } from 'react';
import type { BobalyticsMetricsState, SyncSettings } from '../shared/types';
import { AccountDropdown } from './components/AccountDropdown';
import './styles.css';

export const App: React.FC = () => {
  const [metrics, setMetrics] = useState<BobalyticsMetricsState | null>(null);
  const [settings, setSettings] = useState<SyncSettings | null>(null);
  const [activeTab, setActiveTab] = useState<'account' | 'today' | 'bobfactor' | 'modes' | 'repos'>('account');
  const [isAlwaysOnTop, setIsAlwaysOnTop] = useState(true);

  useEffect(() => {
    if (window.electronApi) {
      window.electronApi.getMetrics().then(setMetrics);
      window.electronApi.getSettings().then((s) => {
        setSettings(s);
        setIsAlwaysOnTop(s.alwaysOnTop);
      });

      const unsubscribe = window.electronApi.onMetricsUpdated((updated) => {
        setMetrics(updated);
      });

      return () => unsubscribe();
    }
  }, []);

  const handleSync = () => {
    if (window.electronApi) {
      window.electronApi.triggerSync().then(setMetrics);
    }
  };

  const handleTogglePin = () => {
    const nextState = !isAlwaysOnTop;
    setIsAlwaysOnTop(nextState);
    if (window.electronApi) {
      window.electronApi.toggleAlwaysOnTop(nextState);
    }
  };

  const handleOpenAuth = () => {
    if (window.electronApi) {
      window.electronApi.openAuthWindow();
    }
  };

  const handleSelectTeam = (teamId: string) => {
    if (window.electronApi) {
      window.electronApi.selectTeam(teamId).then(setMetrics);
    }
  };

  if (!metrics) {
    return (
      <div className="widget-container" style={{ justifyContent: 'center', alignItems: 'center' }}>
        <span>Loading Bobalytics telemetry...</span>
      </div>
    );
  }

  return (
    <div className="widget-container">
      {/* Top Drag Header */}
      <div className="widget-header">
        <div className="widget-title">
          <svg width="14" height="14" viewBox="0 0 32 32" fill="currentColor">
            <path d="M16 2a14 14 0 1 0 14 14A14 14 0 0 0 16 2zm0 26a12 12 0 1 1 12-12 12 12 0 0 1-12 12z" />
            <path d="M16 8a8 8 0 1 0 8 8 8 8 0 0 0-8-8zm0 14a6 6 0 1 1 6-6 6 6 0 0 1-6 6z" />
          </svg>
          <span>Bobalytics</span>
        </div>
        <div className="window-controls">
          <button
            type="button"
            className="control-btn"
            title="Sync now"
            onClick={handleSync}
          >
            <svg width="14" height="14" viewBox="0 0 32 32" fill="currentColor">
              <path d="M12 10H6.78A11 11 0 0 1 27 16h2A13 13 0 0 0 6 7.68V4H4v8h8zM20 22h5.22A11 11 0 0 1 5 16H3a13 13 0 0 0 23 8.32V28h2V20h-8z"/>
            </svg>
          </button>
          <button
            type="button"
            className={`control-btn ${isAlwaysOnTop ? 'pinned' : ''}`}
            title={isAlwaysOnTop ? 'Always on Top (Active)' : 'Always on Top (Inactive)'}
            onClick={handleTogglePin}
            style={{
              color: isAlwaysOnTop ? '#0f62fe' : '#8d8d8d',
              background: isAlwaysOnTop ? 'rgba(15, 98, 254, 0.2)' : 'transparent',
              borderRadius: '4px',
              padding: '4px 6px',
            }}
          >
            <svg width="14" height="14" viewBox="0 0 32 32" fill="currentColor">
              <path d="M26.29 9.71l-4-4a1 1 0 0 0-1.41 0l-5.17 5.17L12 9.17V4a1 1 0 0 0-2 0v5.59L6.29 13.3a1 1 0 0 0 0 1.41l5.29 5.29L3 28.59 4.41 30l8.59-8.59 5.29 5.3a1 1 0 0 0 1.41 0l3.71-3.71H29a1 1 0 0 0 0-2h-5.17l5.17-5.17a1 1 0 0 0 0-1.41zM18.29 23.29L8.71 13.71l2.58-2.58 3.59 3.58a1 1 0 0 0 1.41 0 1 1 0 0 0 0-1.42l-3.58-3.58 2.58-2.58 9.58 9.58z"/>
            </svg>
          </button>
          <button
            type="button"
            className="control-btn"
            title="Connect IBM SSO"
            onClick={handleOpenAuth}
          >
            <svg width="14" height="14" viewBox="0 0 32 32" fill="currentColor">
              <path d="M21 2a8.998 8.998 0 0 0-8.612 11.612L2 24v6h6l3-3h3v-3h3l2.388-2.388A8.996 8.996 0 1 0 21 2zm0 16a7 7 0 0 1-2.032-.302l-.391-.118-.328.261L14.414 21.68l-2.414 2.414V22h-3v3H7v3H3.414L11.85 19.564l.261-.328-.118-.391A6.98 6.98 0 1 1 21 18z"/>
              <circle cx="23" cy="9" r="2"/>
            </svg>
          </button>
          <button
            type="button"
            className="control-btn"
            title="Minimize"
            onClick={() => window.electronApi?.minimizeWindow()}
          >
            −
          </button>
          <button
            type="button"
            className="control-btn"
            title="Close"
            onClick={() => window.electronApi?.closeWindow()}
          >
            ✕
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="widget-tabs">
        <button
          className={`tab-btn ${activeTab === 'account' ? 'active' : ''}`}
          onClick={() => setActiveTab('account')}
        >
          Account & Plan
        </button>
        <button className={`tab-btn ${activeTab === 'today' ? 'active' : ''}`} onClick={() => setActiveTab('today')}>
          Today
        </button>
        <button
          className={`tab-btn ${activeTab === 'bobfactor' ? 'active' : ''}`}
          onClick={() => setActiveTab('bobfactor')}
        >
          Bob Factor
        </button>
        <button className={`tab-btn ${activeTab === 'modes' ? 'active' : ''}`} onClick={() => setActiveTab('modes')}>
          Modes
        </button>
        <button className={`tab-btn ${activeTab === 'repos' ? 'active' : ''}`} onClick={() => setActiveTab('repos')}>
          Repositories
        </button>
      </div>

      {/* Tab Content */}
      <div className="widget-content">
        {activeTab === 'account' && (
          <AccountDropdown
            availableTeams={metrics.availableTeams && metrics.availableTeams.length > 0 ? metrics.availableTeams : undefined}
            selectedTeamId={metrics.selectedTeamId}
            onSelectTeam={handleSelectTeam}
            onRefresh={handleSync}
          />
        )}

        {activeTab === 'today' && (
          <>
            <div className="kpi-grid">
              <div className="kpi-card">
                <span className="kpi-label">Streak</span>
                <span className="kpi-value">{metrics.today.streakDays} Days</span>
                <span className="kpi-sub">🔥 Active Habit</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">Tasks Done</span>
                <span className="kpi-value">{metrics.today.tasksCompletedToday}</span>
                <span className="kpi-sub">⚡ Today's Goal</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">Bobcoins</span>
                <span className="kpi-value">{metrics.today.bobcoinsSpentToday}</span>
                <span className="kpi-sub">💰 Budget Spend</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">Acceptance</span>
                <span className="kpi-value">{metrics.today.acceptanceRateToday}%</span>
                <span className="kpi-sub">🎯 Code Quality</span>
              </div>
            </div>

            <span className="section-title">Top Languages</span>
            <div className="data-list">
              {metrics.languages.map((lang) => (
                <div key={lang.language} className="data-item" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>{lang.language}</span>
                    <span style={{ color: '#0f62fe', fontWeight: 600 }}>{lang.acceptanceRate}% ({lang.linesAccepted} lines)</span>
                  </div>
                  <div className="progress-bar-bg">
                    <div className="progress-bar-fill" style={{ width: `${lang.acceptanceRate}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {activeTab === 'bobfactor' && (
          <div className="data-list">
            <span className="section-title">Compared with Team Average</span>
            {metrics.bobFactor.map((item, idx) => (
              <div key={idx} className="kpi-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#a8a8a8' }}>
                  <span>{item.category}</span>
                  <span style={{ color: item.deltaPercent >= 0 ? '#42be65' : '#fa4d56', fontWeight: 600 }}>
                    {item.deltaPercent >= 0 ? `+${item.deltaPercent}%` : `${item.deltaPercent}%`} vs Team
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: '4px' }}>
                  <span style={{ fontSize: '12px', fontWeight: 500 }}>{item.metric}</span>
                  <span style={{ fontSize: '15px', fontWeight: 700 }}>{item.userValue}</span>
                </div>
                <div style={{ fontSize: '10px', color: '#8d8d8d', marginTop: '2px' }}>
                  Team Avg: {item.teamAverage}
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'modes' && (
          <div className="data-list">
            <span className="section-title">Most Frequently Used Modes</span>
            {metrics.modeUsage.map((m) => (
              <div key={m.mode} className="data-item" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontWeight: 500 }}>{m.mode}</span>
                  <span style={{ color: '#a8a8a8' }}>{m.percentage}% ({m.invocations} runs)</span>
                </div>
                <div className="progress-bar-bg">
                  <div className="progress-bar-fill" style={{ width: `${m.percentage}%`, background: '#8a3ffc' }} />
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'repos' && (
          <div className="data-list">
            <span className="section-title">Repository Impact</span>
            {metrics.repoImpact.map((repo) => (
              <div key={repo.repository} className="kpi-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, fontSize: '12px' }}>
                  <span>{repo.repository}</span>
                  <span style={{ color: '#42be65' }}>{repo.adoptionRate}% Adoption</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#c6c6c6', marginTop: '4px' }}>
                  <span>Commits with Bob: {repo.commitsWithBob}</span>
                  <span>{repo.linesAccepted} / {repo.totalLines} lines</span>
                </div>
                <div className="progress-bar-bg">
                  <div className="progress-bar-fill" style={{ width: `${repo.adoptionRate}%`, background: '#24a148' }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="widget-footer">
        <span
          className="sync-badge"
          style={{
            backgroundColor:
              metrics.dataSource === 'live'
                ? 'rgba(36, 161, 72, 0.2)'
                : metrics.dataSource === 'csv'
                ? 'rgba(15, 98, 254, 0.2)'
                : 'rgba(241, 194, 27, 0.2)',
            color:
              metrics.dataSource === 'live'
                ? '#42be65'
                : metrics.dataSource === 'csv'
                ? '#78a9ff'
                : '#f1c21b',
          }}
        >
          ● Source: {metrics.dataSource === 'live' ? 'LIVE (SSO)' : metrics.dataSource.toUpperCase()}
        </span>
        <span>Synced: {metrics.today.lastSyncTimestamp}</span>
      </div>
    </div>
  );
};
