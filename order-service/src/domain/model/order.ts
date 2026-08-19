import { randomUUID } from 'node:crypto';
import { InvalidOrderError } from '../error/invalid-order.error';
import { OrderStatus } from './order-status';

export class Order {
  private currentStatus: OrderStatus;

  private constructor(
    readonly id: string,
    readonly customerName: string,
    readonly description: string,
    readonly amount: number,
    status: OrderStatus,
    readonly createdAt: Date,
  ) {
    this.currentStatus = status;
  }

  static create(customerName: string, description: string, amount: number): Order {
    if (customerName.trim().length === 0) {
      throw new InvalidOrderError('Order customer name is required');
    }
    if (description.trim().length === 0) {
      throw new InvalidOrderError('Order description is required');
    }
    if (amount <= 0) {
      throw new InvalidOrderError('Order amount must be greater than zero');
    }
    return new Order(randomUUID(), customerName, description, amount, OrderStatus.PENDING, new Date());
  }

  static restore(
    id: string,
    customerName: string,
    description: string,
    amount: number,
    status: OrderStatus,
    createdAt: Date,
  ): Order {
    return new Order(id, customerName, description, amount, status, createdAt);
  }

  get status(): OrderStatus {
    return this.currentStatus;
  }

  markAsPaid(): void {
    this.ensurePending(OrderStatus.PAID);
    this.currentStatus = OrderStatus.PAID;
  }

  markAsPaymentFailed(): void {
    this.ensurePending(OrderStatus.PAYMENT_FAILED);
    this.currentStatus = OrderStatus.PAYMENT_FAILED;
  }

  private ensurePending(target: OrderStatus): void {
    if (this.currentStatus !== OrderStatus.PENDING) {
      throw new InvalidOrderError(
        `Order ${this.id} cannot transition from ${this.currentStatus} to ${target}`,
      );
    }
  }
}
