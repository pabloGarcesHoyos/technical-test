import { Order } from '../../model/order';

export interface GetOrderUseCase {
  execute(id: string): Promise<Order>;
}
