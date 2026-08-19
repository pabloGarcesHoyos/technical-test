import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Order } from '../../domain/model/order';
import { OrderRepositoryPort } from '../../domain/port/out/order-repository.port';
import { OrderOrmEntity } from './entity/order.orm-entity';
import { OrderPersistenceMapper } from './mapper/order-persistence.mapper';

@Injectable()
export class TypeOrmOrderRepository implements OrderRepositoryPort {
  constructor(
    @InjectRepository(OrderOrmEntity)
    private readonly orders: Repository<OrderOrmEntity>,
    private readonly mapper: OrderPersistenceMapper,
  ) {}

  async save(order: Order): Promise<Order> {
    const saved = await this.orders.save(this.mapper.toEntity(order));
    return this.mapper.toDomain(saved);
  }

  async findById(id: string): Promise<Order | null> {
    const entity = await this.orders.findOneBy({ id });
    return entity === null ? null : this.mapper.toDomain(entity);
  }
}
