import fs from 'node:fs';
import path from 'node:path';
import chokidar, { type FSWatcher } from 'chokidar';
import { CsvParserService, type ParsedCsvBundle } from './csvParserService';

export class CsvWatcherService {
  private watcher: FSWatcher | null = null;
  private parser: CsvParserService;
  private inputDir: string;
  private onBundleParsedCallback?: (bundle: ParsedCsvBundle) => void;

  constructor(inputDir: string = path.resolve(process.cwd(), 'input')) {
    this.inputDir = inputDir;
    this.parser = new CsvParserService();
    this.ensureInputDirExists();
  }

  private ensureInputDirExists() {
    if (!fs.existsSync(this.inputDir)) {
      fs.mkdirSync(this.inputDir, { recursive: true });
    }
  }

  public startWatching(onParsed: (bundle: ParsedCsvBundle) => void) {
    this.onBundleParsedCallback = onParsed;
    this.ensureInputDirExists();

    // Ingest latest archive if present
    this.checkLatestInFolder();

    this.watcher = chokidar.watch(this.inputDir, {
      ignored: /(^|[\/\\])\../,
      persistent: true,
      ignoreInitial: false,
      awaitWriteFinish: {
        stabilityThreshold: 500,
        pollInterval: 100,
      },
    });

    this.watcher.on('add', (filePath: string) => {
      this.handleFile(filePath);
    });

    this.watcher.on('change', (filePath: string) => {
      this.handleFile(filePath);
    });
  }

  public stopWatching() {
    if (this.watcher) {
      this.watcher.close();
      this.watcher = null;
    }
  }

  private checkLatestInFolder() {
    try {
      const files = fs.readdirSync(this.inputDir);
      const zipFiles = files
        .filter((f) => f.endsWith('.zip'))
        .map((f) => path.join(this.inputDir, f))
        .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);

      if (zipFiles.length > 0) {
        this.handleFile(zipFiles[0]);
      }
    } catch (e) {
      console.error('Error checking latest archive in input folder:', e);
    }
  }

  private handleFile(filePath: string) {
    if (filePath.endsWith('.zip')) {
      try {
        const bundle = this.parser.parseZipArchive(filePath);
        if (this.onBundleParsedCallback) {
          this.onBundleParsedCallback(bundle);
        }
      } catch (err) {
        console.error(`Failed parsing Bobalytics zip archive ${filePath}:`, err);
      }
    }
  }
}
