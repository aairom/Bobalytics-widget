import { describe, it, expect } from 'vitest';
import { CsvParserService } from '../src/main/services/csvParserService';

describe('CsvParserService', () => {
  const parser = new CsvParserService();

  it('parses Bob Factor CSV rows accurately', () => {
    const csv = `Category,Metric,User Value,Team Average
Code Velocity,PR Cycle Time,1.8,3.4
AI Contribution,Accepted AI Lines,620,310`;

    const result = parser.parseBobFactor(csv);
    expect(result).toHaveLength(2);
    expect(result[0].category).toBe('Code Velocity');
    expect(result[0].userValue).toBe(1.8);
    expect(result[0].teamAverage).toBe(3.4);
    expect(result[0].deltaPercent).toBe(-47);
    expect(result[1].deltaPercent).toBe(100);
  });

  it('parses Repository Impact CSV rows accurately', () => {
    const csv = `Repository,Commits,Lines Accepted,Total Lines
Bobalytics-widget,18,1420,1650
core-backend-api,32,4100,5800`;

    const result = parser.parseRepoImpact(csv);
    expect(result).toHaveLength(2);
    expect(result[0].repository).toBe('Bobalytics-widget');
    expect(result[0].commitsWithBob).toBe(18);
    expect(result[0].adoptionRate).toBe(86);
  });

  it('parses Mode Usage CSV rows and computes relative percentages', () => {
    const csv = `Mode,Invocations
Agent,120
Plan,40
Ask,40`;

    const result = parser.parseModeUsage(csv);
    expect(result).toHaveLength(3);
    expect(result[0].mode).toBe('Agent');
    expect(result[0].percentage).toBe(60);
    expect(result[1].percentage).toBe(20);
    expect(result[2].percentage).toBe(20);
  });

  it('parses Language Contribution CSV rows accurately', () => {
    const csv = `Language,Suggested Lines,Accepted Lines
TypeScript,1000,850
Python,500,400`;

    const result = parser.parseLanguageContribution(csv);
    expect(result).toHaveLength(2);
    expect(result[0].language).toBe('TypeScript');
    expect(result[0].acceptanceRate).toBe(85);
    expect(result[1].acceptanceRate).toBe(80);
  });
});
