import fs from 'node:fs';
import path from 'node:path';
import { CsvParserService } from '../main/services/csvParserService';
import { CacheService } from '../main/services/cacheService';

/**
 * Custom Stdio-based MCP Tool Server for Bobalytics
 * Exposes live & cached telemetry tools to AI assistants / IDEs.
 */
export class BobalyticsMcpServer {
  private cacheService: CacheService;
  private parserService: CsvParserService;

  constructor() {
    this.cacheService = new CacheService();
    this.parserService = new CsvParserService();
  }

  public handleToolCall(toolName: string, args: Record<string, any>) {
    switch (toolName) {
      case 'bobalytics_get_live_metrics': {
        const cached = this.cacheService.loadMetrics();
        return {
          status: 'success',
          data: cached,
          timestamp: new Date().toISOString(),
        };
      }
      case 'bobalytics_ingest_export_file': {
        const filePath = args.filePath;
        if (!filePath || !fs.existsSync(filePath)) {
          return { status: 'error', message: `File not found: ${filePath}` };
        }
        const bundle = this.parserService.parseZipArchive(filePath);
        return {
          status: 'success',
          summary: {
            bobFactorCount: bundle.bobFactor.length,
            repoImpactCount: bundle.repoImpact.length,
            modeUsageCount: bundle.modeUsage.length,
            languagesCount: bundle.languages.length,
          },
        };
      }
      default:
        return { status: 'error', message: `Unknown tool: ${toolName}` };
    }
  }

  public startStdioListener() {
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (chunk: string) => {
      try {
        const lines = chunk.trim().split('\n');
        for (const line of lines) {
          if (!line) continue;
          const req = JSON.parse(line);
          if (req.method === 'tools/list') {
            const response = {
              jsonrpc: '2.0',
              id: req.id,
              result: {
                tools: [
                  {
                    name: 'bobalytics_get_live_metrics',
                    description: 'Get current real-time Bobalytics metrics and KPIs',
                    inputSchema: { type: 'object', properties: {} },
                  },
                  {
                    name: 'bobalytics_ingest_export_file',
                    description: 'Parse a downloaded Bobalytics ZIP archive',
                    inputSchema: {
                      type: 'object',
                      properties: { filePath: { type: 'string' } },
                      required: ['filePath'],
                    },
                  },
                ],
              },
            };
            process.stdout.write(JSON.stringify(response) + '\n');
          } else if (req.method === 'tools/call') {
            const toolResult = this.handleToolCall(req.params.name, req.params.arguments || {});
            const response = {
              jsonrpc: '2.0',
              id: req.id,
              result: {
                content: [{ type: 'text', text: JSON.stringify(toolResult, null, 2) }],
              },
            };
            process.stdout.write(JSON.stringify(response) + '\n');
          }
        }
      } catch (e) {
        console.error('Error processing MCP Stdio request:', e);
      }
    });
  }
}
