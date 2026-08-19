import { PaymentGatewayUnavailableError } from '../../src/domain/error/payment-gateway-unavailable.error';
import { PaymentResult } from '../../src/domain/model/payment-result';
import { PaymentGatewayPort } from '../../src/domain/port/out/payment-gateway.port';

export type FakePaymentGatewayMode = 'APPROVED' | 'REJECTED' | 'UNAVAILABLE';

export interface PaymentInvocation {
  orderId: string;
  amount: number;
}

export class FakePaymentGateway implements PaymentGatewayPort {
  readonly invocations: PaymentInvocation[] = [];

  constructor(private readonly mode: FakePaymentGatewayMode) {}

  async requestPayment(orderId: string, amount: number): Promise<PaymentResult> {
    this.invocations.push({ orderId, amount });

    if (this.mode === 'UNAVAILABLE') {
      throw new PaymentGatewayUnavailableError('Payment service is unavailable');
    }

    return { status: this.mode };
  }
}
