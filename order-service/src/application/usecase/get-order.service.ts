import { OrderNotFoundError } from '../../domain/error/order-not-found.error';
import { Order } from '../../domain/model/order';
import { GetOrderUseCase } from '../../domain/port/in/get-order.use-case';
import { OrderRepositoryPort } from '../../domain/port/out/order-repository.port';

export class GetOrderService implements GetOrderUseCase {
  constructor(private readonly orderRepository: OrderRepositoryPort) {}

  async execute(id: string): Promise<Order> {
    const order = await this.orderRepository.findById(id);

    if (order === null) {
      throw new OrderNotFoundError(id);
    }

    return order;
  }
}
