import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { ProductsController } from './presentation/product.controller';
import { PRODUCT_REPOSITORY } from './application/ports/product.repository.port';
import { DrizzleProductRepository } from './infrastructure/adapters/drizzle-product.repository';
import { CommandHandlers } from './application';
import { QueryHandlers } from './application/queries/handlers';
import { ConfigService } from '@nestjs/config';
import { MongoProductRepository } from './infrastructure/adapters/mongo-product.repository';
import { JsonProductRepository } from './infrastructure/adapters/json-product.repository';

@Module({
  imports: [CqrsModule],
  exports: [PRODUCT_REPOSITORY],
  controllers: [ProductsController],
  providers: [
    ...CommandHandlers,
    ...QueryHandlers,
    DrizzleProductRepository,
    MongoProductRepository,
    JsonProductRepository,
    {
      provide: PRODUCT_REPOSITORY,
      useFactory: (
        configService: ConfigService,
        mongoRepo: MongoProductRepository,
        drizzleRepo: DrizzleProductRepository,
        jsonRepo: JsonProductRepository,
      ) => {
        const database = configService.get<string>('DATABASE');
        if (database === 'mongodb') {
          return mongoRepo;
        }
        if (
          database !== 'json' &&
          Boolean(configService.get<string>('POSTGRES_DATABASE_URL'))
        ) {
          return drizzleRepo;
        }
        return jsonRepo;
      },
      inject: [
        ConfigService,
        MongoProductRepository,
        DrizzleProductRepository,
        JsonProductRepository,
      ],
    },
  ],
})
export class ProductModule {}
