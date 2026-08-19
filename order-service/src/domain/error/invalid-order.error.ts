import { DomainError } from './domain.error';

export class InvalidOrderError extends DomainError {
  constructor(message: string) {
    super('INVALID_ORDER', message);
  }
}
