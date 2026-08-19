import { GetOrderService } from '../src/application/usecase/get-order.service';
import { OrderNotFoundError } from '../src/domain/error/order-not-found.error';
import { Order } from '../src/domain/model/order';
import { OrderStatus } from '../src/domain/model/order-status';
import { InMemoryOrderRepository } from './double/in-memory-order.repository';

describe('GetOrderService', () => {
  let orderRepository: InMemoryOrderRepository;
  let service: GetOrderService;

  beforeEach(() => {
    orderRepository = new InMemoryOrderRepository();
    service = new GetOrderService(orderRepository);
  });

  it('returns the stored order with all its fields', async () => {
    const stored = Order.restore(
      '3f1a2b4c-5d6e-7f80-9a1b-2c3d4e5f6a7b',
      'Ada Lovelace',
      'Annual subscription',
      800000,
      OrderStatus.PAID,
      new Date('2026-08-19T14:32:10.123Z'),
    );
    await orderRepository.save(stored);

    const order = await service.execute(stored.id);

    expect({
      id: order.id,
      customerName: order.customerName,
      description: order.description,
      amount: order.amount,
      status: order.status,
      createdAt: order.createdAt.toISOString(),
    }).toEqual({
      id: '3f1a2b4c-5d6e-7f80-9a1b-2c3d4e5f6a7b',
      customerName: 'Ada Lovelace',
      description: 'Annual subscription',
      amount: 800000,
      status: OrderStatus.PAID,
      createdAt: '2026-08-19T14:32:10.123Z',
    });
  });

  it('fails when the order does not exist', async () => {
    await expect(service.execute('unknown-id')).rejects.toBeInstanceOf(OrderNotFoundError);
  });
});
