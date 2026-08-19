import { DomainError } from './domain.error';

export class PaymentGatewayUnavailableError extends DomainError {
  constructor(message: string) {
    super('PAYMENT_GATEWAY_UNAVAILABLE', message);
  }
}
