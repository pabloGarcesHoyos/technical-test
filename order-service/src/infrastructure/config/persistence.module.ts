import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OrderOrmEntity } from '../persistence/entity/order.orm-entity';
import { OrderPersistenceMapper } from '../persistence/mapper/order-persistence.mapper';
import { TypeOrmOrderRepository } from '../persistence/typeorm-order.repository';
import { ORDER_REPOSITORY } from './tokens';

@Module({
  imports: [TypeOrmModule.forFeature([OrderOrmEntity])],
  providers: [
    OrderPersistenceMapper,
    {
      provide: ORDER_REPOSITORY,
      useClass: TypeOrmOrderRepository,
    },
  ],
  exports: [ORDER_REPOSITORY],
})
export class PersistenceModule {}
