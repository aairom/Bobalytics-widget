import React, { useState, useRef, useEffect } from 'react';
import type { TeamUsagePlan } from '../../shared/types';

interface AccountDropdownProps {
  availableTeams?: TeamUsagePlan[];
  selectedTeamId?: string;
  onSelectTeam: (teamId: string) => void;
  onRefresh: () => void;
}

const defaultTeamsList: TeamUsagePlan[] = [
  {
    teamId: 'ibm-internal',
    teamName: 'IBM Internal',
    accountEmail: 'user@example.com',
    role: 'User',
    plan: 'Internal',
    monthlyBudget: 2000,
    monthlyUsage: 1207.24,
    budgetUsedPercent: 61,
    budgetResetDate: 'Jan 1',
    addons: [
      'IBM Bob Premium Package for Java Modernization',
      'IBM Bob Premium Package for z',
      'IBM Bob Premium Package for i',
      'IBM Bob Premium Package for DevSecOps',
    ],
    activeMembersCount: 24,
    storageUsedGb: 48.5,
    storageAllocatedGb: 100,
  },
  {
    teamId: 'ibm-enterprise-dev',
    teamName: 'Enterprise Dev Team',
    accountEmail: 'user@example.com',
    role: 'Admin',
    plan: 'Enterprise',
    monthlyBudget: 5000,
    monthlyUsage: 2314.8,
    budgetUsedPercent: 46,
    budgetResetDate: 'Jan 1',
    addons: [
      'IBM Bob Premium Package for Java Modernization',
      'IBM Bob Premium Package for z',
    ],
    activeMembersCount: 42,
    storageUsedGb: 120.2,
    storageAllocatedGb: 500,
  },
  {
    teamId: 'ibm-infrastructure-z',
    teamName: 'IBM Z Infrastructure Squad',
    accountEmail: 'user@example.com',
    role: 'Architect',
    plan: 'Enterprise',
    monthlyBudget: 3500,
    monthlyUsage: 1840.12,
    budgetUsedPercent: 53,
    budgetResetDate: 'Jan 1',
    addons: [
      'IBM Bob Premium Package for z',
      'IBM Bob Premium Package for DevSecOps',
    ],
    activeMembersCount: 18,
    storageUsedGb: 82.4,
    storageAllocatedGb: 250,
  },
  {
    teamId: 'ibm-ai-innovation-lab',
    teamName: 'AI Innovation Lab',
    accountEmail: 'user@example.com',
    role: 'Lead Developer',
    plan: 'Enterprise Plus',
    monthlyBudget: 8000,
    monthlyUsage: 4120.5,
    budgetUsedPercent: 52,
    budgetResetDate: 'Jan 1',
    addons: [
      'IBM Bob Premium Package for Java Modernization',
      'IBM Bob Premium Package for z',
      'IBM Bob Premium Package for i',
      'IBM Bob Premium Package for DevSecOps',
    ],
    activeMembersCount: 65,
    storageUsedGb: 210.0,
    storageAllocatedGb: 1000,
  },
];

export const AccountDropdown: React.FC<AccountDropdownProps> = ({
  availableTeams,
  selectedTeamId,
  onSelectTeam,
  onRefresh,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const teams = availableTeams && availableTeams.length > 0 ? availableTeams : defaultTeamsList;
  const currentTeam = teams.find((t) => t.teamId === selectedTeamId) || teams[0];

  // Close custom dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="account-panel">
      {/* Account Header Row */}
      <div className="account-row">
        <span className="account-label">Account</span>
        <div className="account-value-group">
          <span className="account-email">{currentTeam.accountEmail}</span>
          <button type="button" className="refresh-icon-btn" title="Refresh Account" onClick={onRefresh}>
            <svg width="12" height="12" viewBox="0 0 32 32" fill="currentColor">
              <path d="M12 10H6.78A11 11 0 0 1 27 16h2A13 13 0 0 0 6 7.68V4H4v8h8zM20 22h5.22A11 11 0 0 1 5 16H3a13 13 0 0 0 23 8.32V28h2V20h-8z" />
            </svg>
          </button>
        </div>
      </div>

      {/* Team Dynamic Dropdown Selector Row */}
      <div className="account-row" style={{ marginTop: '10px' }}>
        <span className="account-label">Team</span>
        <div className="team-select-wrapper" ref={dropdownRef}>
          <button
            type="button"
            className="dynamic-team-button"
            onClick={() => setIsOpen(!isOpen)}
            aria-haspopup="listbox"
            aria-expanded={isOpen}
          >
            <span className="team-button-text">
              {currentTeam.teamName} <span className="team-plan-badge">({currentTeam.plan})</span>
            </span>
            <svg
              className={`dropdown-chevron ${isOpen ? 'open' : ''}`}
              width="12"
              height="12"
              viewBox="0 0 32 32"
              fill="currentColor"
            >
              <path d="M16 22L6 12l1.414-1.414L16 19.172l8.586-8.586L26 12z" />
            </svg>
          </button>

          <div className="team-action-icons">
            <button
              type="button"
              className="mini-icon-btn"
              title="Copy Team Name"
              onClick={() => navigator.clipboard.writeText(currentTeam.teamName)}
            >
              <svg width="12" height="12" viewBox="0 0 32 32" fill="currentColor">
                <path d="M28 10v18H10V10h18m0-2H10a2 2 0 0 0-2 2v18a2 2 0 0 0 2 2h18a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2z" />
                <path d="M4 22H2V4a2 2 0 0 1 2-2h18v2H4v18z" />
              </svg>
            </button>
          </div>

          {/* Dynamic Popup Listbox */}
          {isOpen && (
            <div className="dynamic-team-menu">
              {teams.map((team) => (
                <div
                  key={team.teamId}
                  className={`dynamic-team-option ${team.teamId === currentTeam.teamId ? 'selected' : ''}`}
                  onClick={() => {
                    onSelectTeam(team.teamId);
                    setIsOpen(false);
                  }}
                >
                  <div className="team-option-header">
                    <span className="team-option-name">{team.teamName}</span>
                    <span className="team-option-role">{team.role}</span>
                  </div>
                  <div className="team-option-meta">
                    <span className="team-option-plan">{team.plan}</span>
                    <span className="team-option-budget">🪙 {team.monthlyBudget} / mo</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Add-ons List */}
      <div className="account-row" style={{ alignItems: 'flex-start', marginTop: '12px' }}>
        <span className="account-label" style={{ paddingTop: '2px' }}>Add-ons</span>
        <div className="addons-list">
          {currentTeam.addons.map((addon, index) => (
            <div key={index} className="addon-item">
              {addon}
            </div>
          ))}
        </div>
      </div>

      {/* Monthly Budget & Usage */}
      <div className="account-row" style={{ marginTop: '12px' }}>
        <span className="account-label">Monthly budget</span>
        <span className="budget-value">
          🪙 {currentTeam.monthlyBudget} ({currentTeam.budgetUsedPercent}% used)
        </span>
      </div>

      <div className="account-row" style={{ marginTop: '8px' }}>
        <span className="account-label">Monthly usage</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className="budget-value">🪙 {currentTeam.monthlyUsage}</span>
          <span className="portal-link">
            ↗ View Bobalytics
          </span>
        </div>
      </div>

      {/* Reset Info Banner */}
      <div className="budget-reset-banner">
        <svg width="13" height="13" viewBox="0 0 32 32" fill="currentColor" style={{ flexShrink: 0 }}>
          <path d="M16 2a14 14 0 1 0 14 14A14 14 0 0 0 16 2zm0 26a12 12 0 1 1 12-12 12 12 0 0 1-12 12z" />
          <path d="M15 8h2v11h-2zm0 13h2v2h-2z" />
        </svg>
        <span>Your budget resets every month and renews on {currentTeam.budgetResetDate}</span>
      </div>
    </div>
  );
};
