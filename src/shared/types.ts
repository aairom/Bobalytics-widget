export interface BobFactorData {
  category: string;
  metric: string;
  userValue: number;
  teamAverage: number;
  deltaPercent: number;
}

export interface RepoImpactData {
  repository: string;
  commitsWithBob: number;
  linesAccepted: number;
  totalLines: number;
  adoptionRate: number;
}

export interface ModeUsageData {
  mode: string;
  invocations: number;
  percentage: number;
}

export interface LanguageContributionData {
  language: string;
  linesSuggested: number;
  linesAccepted: number;
  acceptanceRate: number;
}

export interface TodayStats {
  streakDays: number;
  tasksCompletedToday: number;
  bobcoinsSpentToday: number;
  acceptanceRateToday: number;
  lastSyncTimestamp: string;
}

export interface TeamUsagePlan {
  teamId: string;
  teamName: string;
  accountEmail: string;
  role: string;
  plan: string;
  monthlyBudget: number;
  monthlyUsage: number;
  budgetUsedPercent: number;
  budgetResetDate: string;
  addons: string[];
  activeMembersCount?: number;
  storageUsedGb?: number;
  storageAllocatedGb?: number;
}

export interface BobalyticsMetricsState {
  today: TodayStats;
  bobFactor: BobFactorData[];
  repoImpact: RepoImpactData[];
  modeUsage: ModeUsageData[];
  languages: LanguageContributionData[];
  accountPlan?: TeamUsagePlan;
  availableTeams?: TeamUsagePlan[];
  selectedTeamId?: string;
  syncStatus: 'idle' | 'syncing' | 'error';
  lastError?: string;
  dataSource: 'live' | 'csv' | 'mock';
  pinnedKpis: string[];
}

export interface SyncSettings {
  autoRefreshIntervalSeconds: number;
  dataSource: 'live' | 'csv' | 'mock';
  portalUrl: string;
  alwaysOnTop: boolean;
  theme: 'dark' | 'light' | 'g100' | 'g90' | 'g10' | 'white';
}
