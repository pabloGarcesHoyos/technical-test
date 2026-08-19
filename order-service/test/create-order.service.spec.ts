import { CreateOrderService } from '../src/application/usecase/create-order.service';
import { InvalidOrderError } from '../src/domain/error/invalid-order.error';
import { OrderStatus } from '../src/domain/model/order-status';
import { CreateOrderCommand } from '../src/domain/port/in/create-order.use-case';
import { FakePaymentGateway, FakePaymentGatewayMode } from './double/fake-payment.gateway';
import { InMemoryOrderRepository } from './double/in-memory-order.repository';

describe('CreateOrderService', () => {
  let orderRepository: InMemoryOrderRepository;

  const validCommand: CreateOrderCommand = {
    customerName: 'Ada Lovelace',
    description: 'Annual subscription',
    amount: 800000,
  };

  const serviceWith = (mode: FakePaymentGatewayMode): [CreateOrderService, FakePaymentGateway] => {
    const paymentGateway = new FakePaymentGateway(mode);
    return [new CreateOrderService(orderRepository, paymentGateway), paymentGateway];
  };

  beforeEach(() => {
    orderRepository = new InMemoryOrderRepository();
  });

  it('marks the order as paid when the payment is approved', async () => {
    const [service] = serviceWith('APPROVED');

    const order = await service.execute(validCommand);

    expect(order.status).toBe(OrderStatus.PAID);
  });

  it('persists the order as paid when the payment is approved', async () => {
    const [service] = serviceWith('APPROVED');

    const order = await service.execute(validCommand);

    await expect(orderRepository.findById(order.id)).resolves.toHaveProperty(
      'status',
      OrderStatus.PAID,
    );
  });

  it('marks the order as payment failed when the payment is rejected', async () => {
    const [service] = serviceWith('REJECTED');

    const order = await service.execute(validCommand);

    expect(order.status).toBe(OrderStatus.PAYMENT_FAILED);
  });

  it('persists the order as payment failed when the payment is rejected', async () => {
    const [service] = serviceWith('REJECTED');

    const order = await service.execute(validCommand);

    await expect(orderRepository.findById(order.id)).resolves.toHaveProperty(
      'status',
      OrderStatus.PAYMENT_FAILED,
    );
  });

  it('leaves the order pending when the payment gateway is unavailable', async () => {
    const [service] = serviceWith('UNAVAILABLE');

    const order = await service.execute(validCommand);

    expect(order.status).toBe(OrderStatus.PENDING);
  });

  it('persists the pending order when the payment gateway is unavailable', async () => {
    const [service] = serviceWith('UNAVAILABLE');

    const order = await service.execute(validCommand);

    await expect(orderRepository.findById(order.id)).resolves.toHaveProperty(
      'status',
      OrderStatus.PENDING,
    );
  });

  it('requests the payment with the identifier and amount of the created order', async () => {
    const [service, paymentGateway] = serviceWith('APPROVED');

    const order = await service.execute(validCommand);

    expect(paymentGateway.invocations).toEqual([{ orderId: order.id, amount: order.amount }]);
  });

  it('rejects an order with a zero amount', async () => {
    const [service] = serviceWith('APPROVED');

    await expect(service.execute({ ...validCommand, amount: 0 })).rejects.toBeInstanceOf(
      InvalidOrderError,
    );
  });

  it('does not persist anything when the order amount is invalid', async () => {
    const [service] = serviceWith('APPROVED');

    await expect(service.execute({ ...validCommand, amount: 0 })).rejects.toBeInstanceOf(
      InvalidOrderError,
    );
    expect(orderRepository.count()).toBe(0);
  });

  it('rejects an order with a blank customer name', async () => {
    const [service] = serviceWith('APPROVED');

    await expect(service.execute({ ...validCommand, customerName: '   ' })).rejects.toBeInstanceOf(
      InvalidOrderError,
    );
  });

  it('rejects an order with an empty description', async () => {
    const [service] = serviceWith('APPROVED');

    await expect(service.execute({ ...validCommand, description: '' })).rejects.toBeInstanceOf(
      InvalidOrderError,
    );
  });
});
