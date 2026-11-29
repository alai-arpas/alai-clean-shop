import {
  BadRequestException,
  Controller,
  Get,
  Header,
  NotFoundException,
  Query,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { JsonFileStore } from '../infrastructure/database/json/json-file.store';
import { resolveConfinedRepoFile } from './repo-file.guard';

@Controller()
export class PlaygroundController {
  private readonly notificationsStore: JsonFileStore<Record<string, unknown>>;
  private readonly paymentsStore: JsonFileStore<Record<string, unknown>>;
  private readonly workspaceRoot = process.cwd();
  private readonly angularIndexPath = join(
    process.cwd(),
    'frontend',
    'dist',
    'clean-shop-web',
    'browser',
    'index.html',
  );

  constructor(configService: ConfigService) {
    const baseDir = configService.get<string>('JSON_DATA_DIR');
    this.notificationsStore = new JsonFileStore('notifications.json', baseDir);
    this.paymentsStore = new JsonFileStore('payments.json', baseDir);
  }

  @Get([
    '',
    'shop',
    'learn',
    'manage/orders',
    'manage/customers',
    'manage/events',
  ])
  @Header('Content-Type', 'text/html; charset=utf-8')
  serveAngularApp(): string {
    if (existsSync(this.angularIndexPath)) {
      return readFileSync(this.angularIndexPath, 'utf-8');
    }
    return '<!doctype html><html lang="it"><body><h1>Clean Shop Angular build mancante</h1><p>Esegui <code>npm run build:web</code> per compilare il frontend Angular.</p></body></html>';
  }

  @Get('playground/notifications')
  async listNotifications(): Promise<Record<string, unknown>[]> {
    return this.notificationsStore.readAll();
  }

  @Get('playground/payments')
  async listPayments(): Promise<Record<string, unknown>[]> {
    return this.paymentsStore.readAll();
  }

  @Get('playground/docs/content')
  readDoc(@Query('path') requestedPath?: string): {
    path: string;
    content: string;
  } {
    if (!requestedPath) {
      throw new BadRequestException('Parametro path obbligatorio');
    }
    const resolved = resolveConfinedRepoFile(
      this.workspaceRoot,
      requestedPath,
      'doc',
    );
    if (!resolved) {
      throw new NotFoundException('Documento non trovato o percorso non consentito');
    }
    return {
      path: resolved.relativePath,
      content: readFileSync(resolved.absolutePath, 'utf-8'),
    };
  }

  @Get('playground/source')
  readSource(@Query('path') requestedPath?: string): {
    path: string;
    language: string;
    content: string;
  } {
    if (!requestedPath) {
      throw new BadRequestException('Parametro path obbligatorio');
    }
    const resolved = resolveConfinedRepoFile(
      this.workspaceRoot,
      requestedPath,
      'source',
    );
    if (!resolved) {
      throw new NotFoundException('File sorgente non trovato o percorso non consentito');
    }
    const languageMap: Record<string, string> = {
      '.ts': 'typescript',
      '.html': 'xml',
      '.css': 'css',
      '.json': 'json',
      '.md': 'markdown',
    };
    return {
      path: resolved.relativePath,
      language: languageMap[resolved.extension] ?? 'plaintext',
      content: readFileSync(resolved.absolutePath, 'utf-8'),
    };
  }
}
