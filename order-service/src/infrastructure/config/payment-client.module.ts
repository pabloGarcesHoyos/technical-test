import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { HttpPaymentGateway } from '../client/http-payment.gateway';
import { PAYMENT_GATEWAY } from './tokens';

@Module({
  imports: [HttpModule],
  providers: [
    {
      provide: PAYMENT_GATEWAY,
      useClass: HttpPaymentGateway,
    },
  ],
  exports: [PAYMENT_GATEWAY],
})
export class PaymentClientModule {}
