import { PaymentGatewayUnavailableError } from '../../domain/error/payment-gateway-unavailable.error';
import { Order } from '../../domain/model/order';
import {
  CreateOrderCommand,
  CreateOrderUseCase,
} from '../../domain/port/in/create-order.use-case';
import { OrderRepositoryPort } from '../../domain/port/out/order-repository.port';
import { PaymentGatewayPort } from '../../domain/port/out/payment-gateway.port';

export class CreateOrderService implements CreateOrderUseCase {
  constructor(
    private readonly orderRepository: OrderRepositoryPort,
    private readonly paymentGateway: PaymentGatewayPort,
  ) {}

  async execute(command: CreateOrderCommand): Promise<Order> {
    const pendingOrder = await this.orderRepository.save(
      Order.create(command.customerName, command.description, command.amount),
    );

    try {
      const paymentResult = await this.paymentGateway.requestPayment(
        pendingOrder.id,
        pendingOrder.amount,
      );

      if (paymentResult.status === 'APPROVED') {
        pendingOrder.markAsPaid();
      } else {
        pendingOrder.markAsPaymentFailed();
      }

      return await this.orderRepository.save(pendingOrder);
    } catch (error) {
      if (error instanceof PaymentGatewayUnavailableError) {
        return pendingOrder;
      }
      throw error;
    }
  }
}
