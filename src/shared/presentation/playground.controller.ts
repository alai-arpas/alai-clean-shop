import { Controller, Get, Header } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { JsonFileStore } from '../infrastructure/database/json/json-file.store';

@Controller()
export class PlaygroundController {
  private readonly notificationsStore: JsonFileStore<Record<string, unknown>>;
  private readonly paymentsStore: JsonFileStore<Record<string, unknown>>;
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
}
