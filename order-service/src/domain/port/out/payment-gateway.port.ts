import { PaymentResult } from '../../model/payment-result';

export interface PaymentGatewayPort {
  requestPayment(orderId: string, amount: number): Promise<PaymentResult>;
}
