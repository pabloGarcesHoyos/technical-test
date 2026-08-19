import { Order } from '../../model/order';

export interface CreateOrderCommand {
  customerName: string;
  description: string;
  amount: number;
}

export interface CreateOrderUseCase {
  execute(command: CreateOrderCommand): Promise<Order>;
}
