import fs from 'node:fs';
import path from 'node:path';
import AdmZip from 'adm-zip';
import { parse } from 'csv-parse/sync';
import type {
  BobFactorData,
  RepoImpactData,
  ModeUsageData,
  LanguageContributionData,
} from '../../shared/types';

export interface ParsedCsvBundle {
  bobFactor: BobFactorData[];
  repoImpact: RepoImpactData[];
  modeUsage: ModeUsageData[];
  languages: LanguageContributionData[];
}

export class CsvParserService {
  public parseZipArchive(zipFilePath: string): ParsedCsvBundle {
    const zip = new AdmZip(zipFilePath);
    const zipEntries = zip.getEntries();

    let bobFactor: BobFactorData[] = [];
    let repoImpact: RepoImpactData[] = [];
    let modeUsage: ModeUsageData[] = [];
    let languages: LanguageContributionData[] = [];

    for (const entry of zipEntries) {
      if (entry.isDirectory || !entry.entryName.endsWith('.csv')) continue;
      const content = entry.getData().toString('utf8');
      const filename = entry.entryName.toLowerCase();

      if (filename.includes('bob_factor') || filename.includes('factor')) {
        bobFactor = this.parseBobFactor(content);
      } else if (filename.includes('repo') || filename.includes('repository')) {
        repoImpact = this.parseRepoImpact(content);
      } else if (filename.includes('mode') || filename.includes('usage')) {
        modeUsage = this.parseModeUsage(content);
      } else if (filename.includes('language') || filename.includes('contribution')) {
        languages = this.parseLanguageContribution(content);
      }
    }

    return { bobFactor, repoImpact, modeUsage, languages };
  }

  public parseBobFactor(csvContent: string): BobFactorData[] {
    const records = parse(csvContent, { columns: true, skip_empty_lines: true, trim: true });
    return records.map((r: Record<string, string>) => {
      const userVal = parseFloat(r['User Value'] || r['user_value'] || r['You'] || '0');
      const teamAvg = parseFloat(r['Team Average'] || r['team_average'] || r['Team'] || '0');
      const delta = teamAvg > 0 ? Math.round(((userVal - teamAvg) / teamAvg) * 100) : 0;
      return {
        category: r['Category'] || r['category'] || 'General',
        metric: r['Metric'] || r['metric'] || 'Bob Factor',
        userValue: userVal,
        teamAverage: teamAvg,
        deltaPercent: delta,
      };
    });
  }

  public parseRepoImpact(csvContent: string): RepoImpactData[] {
    const records = parse(csvContent, { columns: true, skip_empty_lines: true, trim: true });
    return records.map((r: Record<string, string>) => {
      const accepted = parseInt(r['Lines Accepted'] || r['lines_accepted'] || r['Accepted'] || '0', 10);
      const total = parseInt(r['Total Lines'] || r['total_lines'] || r['Total'] || '1', 10);
      return {
        repository: r['Repository'] || r['repository'] || r['Repo'] || 'unknown',
        commitsWithBob: parseInt(r['Commits'] || r['commits_with_bob'] || '0', 10),
        linesAccepted: accepted,
        totalLines: total,
        adoptionRate: total > 0 ? Math.min(100, Math.round((accepted / total) * 100)) : 0,
      };
    });
  }

  public parseModeUsage(csvContent: string): ModeUsageData[] {
    const records = parse(csvContent, { columns: true, skip_empty_lines: true, trim: true });
    const totalInvocations = records.reduce((acc: number, r: Record<string, string>) => {
      return acc + parseInt(r['Invocations'] || r['Count'] || r['invocations'] || '0', 10);
    }, 0);

    return records.map((r: Record<string, string>) => {
      const count = parseInt(r['Invocations'] || r['Count'] || r['invocations'] || '0', 10);
      return {
        mode: r['Mode'] || r['mode'] || 'Agent',
        invocations: count,
        percentage: totalInvocations > 0 ? Math.round((count / totalInvocations) * 100) : 0,
      };
    });
  }

  public parseLanguageContribution(csvContent: string): LanguageContributionData[] {
    const records = parse(csvContent, { columns: true, skip_empty_lines: true, trim: true });
    return records.map((r: Record<string, string>) => {
      const suggested = parseInt(r['Suggested Lines'] || r['suggested_lines'] || '0', 10);
      const accepted = parseInt(r['Accepted Lines'] || r['accepted_lines'] || '0', 10);
      return {
        language: r['Language'] || r['language'] || 'TypeScript',
        linesSuggested: suggested,
        linesAccepted: accepted,
        acceptanceRate: suggested > 0 ? Math.round((accepted / suggested) * 100) : 0,
      };
    });
  }
}
