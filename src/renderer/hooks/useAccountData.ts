import { useEffect, useState } from 'react';
import type { TeamUsagePlan } from '../../shared/types';

export function useAccountData() {
  const [accounts, setAccounts] = useState<TeamUsagePlan[]>([]);
  const [plan, setPlan] = useState<TeamUsagePlan | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        if (window.electronApi) {
          const metrics = await window.electronApi.getMetrics();
          if (metrics.availableTeams && metrics.availableTeams.length > 0) {
            setAccounts(metrics.availableTeams);
            const active = metrics.availableTeams.find((t) => t.teamId === metrics.selectedTeamId) || metrics.availableTeams[0];
            setPlan(active);
          }
        }
      } catch (err: any) {
        setError(err.message || 'Failed to fetch account telemetry');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  return { accounts, plan, loading, error };
}
