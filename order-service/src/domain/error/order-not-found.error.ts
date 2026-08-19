import { DomainError } from './domain.error';

export class OrderNotFoundError extends DomainError {
  constructor(id: string) {
    super('ORDER_NOT_FOUND', `Order ${id} was not found`);
  }
}
