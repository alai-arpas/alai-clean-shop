import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

export class JsonFileStore<TRecord> {
  private readonly filePath: string;
  private writeQueue: Promise<void> = Promise.resolve();

  constructor(filename: string, baseDir?: string) {
    const dir =
      baseDir ?? process.env.JSON_DATA_DIR ?? resolve(process.cwd(), 'data');
    this.filePath = resolve(dir, filename);
  }

  async readAll(): Promise<TRecord[]> {
    await this.writeQueue;
    try {
      const raw = await readFile(this.filePath, 'utf8');
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as TRecord[]) : [];
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        await this.ensureFile();
        return [];
      }
      throw error;
    }
  }

  async writeAll(records: TRecord[]): Promise<void> {
    const run = async () => {
      await mkdir(dirname(this.filePath), { recursive: true });
      await writeFile(this.filePath, JSON.stringify(records, null, 2), 'utf8');
    };
    this.writeQueue = this.writeQueue.then(run, run);
    await this.writeQueue;
  }

  async update(updater: (records: TRecord[]) => TRecord[]): Promise<void> {
    const run = async () => {
      let current: TRecord[] = [];
      try {
        const raw = await readFile(this.filePath, 'utf8');
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          current = parsed as TRecord[];
        }
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
          throw error;
        }
      }

      const next = updater(current);
      await mkdir(dirname(this.filePath), { recursive: true });
      await writeFile(this.filePath, JSON.stringify(next, null, 2), 'utf8');
    };

    this.writeQueue = this.writeQueue.then(run, run);
    await this.writeQueue;
  }

  private async ensureFile(): Promise<void> {
    await mkdir(dirname(this.filePath), { recursive: true });
    await writeFile(this.filePath, '[]\n', 'utf8');
  }
}
