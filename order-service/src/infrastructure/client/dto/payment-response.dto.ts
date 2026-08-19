export interface PaymentResponseDto {
  paymentId: string;
  orderId: string;
  status: 'APPROVED' | 'REJECTED';
}
