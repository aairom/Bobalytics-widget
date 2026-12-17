import fs from 'node:fs';
import path from 'node:path';
import { app } from 'electron';
import type { BobalyticsMetricsState, SyncSettings } from '../../shared/types';

export class CacheService {
  private cacheFilePath: string;

  constructor() {
    const userDataPath = app?.getPath ? app.getPath('userData') : path.resolve(process.cwd(), 'output');
    if (!fs.existsSync(userDataPath)) {
      fs.mkdirSync(userDataPath, { recursive: true });
    }
    this.cacheFilePath = path.join(userDataPath, 'bobalytics-cache.json');
  }

  public saveMetrics(metrics: BobalyticsMetricsState): void {
    try {
      fs.writeFileSync(this.cacheFilePath, JSON.stringify(metrics, null, 2), 'utf-8');
    } catch (e) {
      console.error('Failed to write metrics cache:', e);
    }
  }

  public loadMetrics(): BobalyticsMetricsState | null {
    try {
      if (fs.existsSync(this.cacheFilePath)) {
        const raw = fs.readFileSync(this.cacheFilePath, 'utf-8');
        return JSON.parse(raw);
      }
    } catch (e) {
      console.error('Failed to load metrics cache:', e);
    }
    return null;
  }
}
