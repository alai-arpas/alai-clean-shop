import { Controller, Get, Header } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JsonFileStore } from '../infrastructure/database/json/json-file.store';
import { PLAYGROUND_HTML } from './playground.page';

@Controller()
export class PlaygroundController {
  private readonly notificationsStore: JsonFileStore<Record<string, unknown>>;
  private readonly paymentsStore: JsonFileStore<Record<string, unknown>>;

  constructor(configService: ConfigService) {
    const baseDir = configService.get<string>('JSON_DATA_DIR');
    this.notificationsStore = new JsonFileStore('notifications.json', baseDir);
    this.paymentsStore = new JsonFileStore('payments.json', baseDir);
  }

  @Get()
  @Header('Content-Type', 'text/html; charset=utf-8')
  index(): string {
    return PLAYGROUND_HTML;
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
