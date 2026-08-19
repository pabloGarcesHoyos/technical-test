import { Injectable } from '@nestjs/common';
import { Order } from '../../../domain/model/order';
import { OrderStatus } from '../../../domain/model/order-status';
import { OrderOrmEntity } from '../entity/order.orm-entity';

@Injectable()
export class OrderPersistenceMapper {
  toEntity(order: Order): OrderOrmEntity {
    const entity = new OrderOrmEntity();
    entity.id = order.id;
    entity.customerName = order.customerName;
    entity.description = order.description;
    entity.amount = order.amount;
    entity.status = order.status;
    entity.createdAt = order.createdAt;
    return entity;
  }

  toDomain(entity: OrderOrmEntity): Order {
    return Order.restore(
      entity.id,
      entity.customerName,
      entity.description,
      entity.amount,
      entity.status as OrderStatus,
      entity.createdAt,
    );
  }
}
