import { HttpService } from '@nestjs/axios';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { PaymentGatewayUnavailableError } from '../../domain/error/payment-gateway-unavailable.error';
import { PaymentResult } from '../../domain/model/payment-result';
import { PaymentGatewayPort } from '../../domain/port/out/payment-gateway.port';
import { PaymentRequestDto } from './dto/payment-request.dto';
import { PaymentResponseDto } from './dto/payment-response.dto';

@Injectable()
export class HttpPaymentGateway implements PaymentGatewayPort {
  private readonly baseUrl: string;
  private readonly timeoutMs: number;

  constructor(
    private readonly httpService: HttpService,
    configService: ConfigService,
  ) {
    this.baseUrl = configService.get<string>('PAYMENT_SERVICE_URL', 'http://localhost:8080');
    this.timeoutMs = Number(configService.get<string>('PAYMENT_SERVICE_TIMEOUT_MS', '5000'));
  }

  async requestPayment(orderId: string, amount: number): Promise<PaymentResult> {
    const request: PaymentRequestDto = { orderId, amount };

    try {
      const response = await firstValueFrom(
        this.httpService.post<PaymentResponseDto>(`${this.baseUrl}/payments`, request, {
          timeout: this.timeoutMs,
        }),
      );
      return { status: response.data.status };
    } catch {
      throw new PaymentGatewayUnavailableError(`Payment service at ${this.baseUrl} is unavailable`);
    }
  }
}
