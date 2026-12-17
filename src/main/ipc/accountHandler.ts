import { ipcMain } from 'electron';
import { LiveRestService } from '../services/liveRestService';
import { IPC_CHANNELS } from '../../shared/constants';

export function registerAccountHandlers(liveRestService: LiveRestService) {
  ipcMain.handle(IPC_CHANNELS.FETCH_ACCOUNT_DATA, async () => {
    try {
      const accounts = await liveRestService.fetchUserAccounts();
      const currentPlan = accounts[0] || null;
      return { success: true, accounts, currentPlan };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle(IPC_CHANNELS.FETCH_TEAM_USAGE_PLAN, async (_event, teamId: string) => {
    try {
      const usagePlan = await liveRestService.fetchTeamUsageMetrics(teamId);
      return { success: true, usagePlan };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  });
}
