import { Order } from '../../src/domain/model/order';
import { OrderRepositoryPort } from '../../src/domain/port/out/order-repository.port';

export class InMemoryOrderRepository implements OrderRepositoryPort {
  private readonly orders = new Map<string, Order>();

  async save(order: Order): Promise<Order> {
    this.orders.set(order.id, order);
    return order;
  }

  async findById(id: string): Promise<Order | null> {
    return this.orders.get(id) ?? null;
  }

  count(): number {
    return this.orders.size;
  }
}
