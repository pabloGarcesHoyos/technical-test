import { Module } from '@nestjs/common';
import { CreateOrderService } from '../../application/usecase/create-order.service';
import { GetOrderService } from '../../application/usecase/get-order.service';
import { OrderRepositoryPort } from '../../domain/port/out/order-repository.port';
import { PaymentGatewayPort } from '../../domain/port/out/payment-gateway.port';
import { OrderController } from '../rest/order.controller';
import { OrderRestMapper } from '../rest/mapper/order-rest.mapper';
import { PaymentClientModule } from './payment-client.module';
import { PersistenceModule } from './persistence.module';
import {
  CREATE_ORDER_USE_CASE,
  GET_ORDER_USE_CASE,
  ORDER_REPOSITORY,
  PAYMENT_GATEWAY,
} from './tokens';

@Module({
  imports: [PersistenceModule, PaymentClientModule],
  controllers: [OrderController],
  providers: [
    OrderRestMapper,
    {
      provide: CREATE_ORDER_USE_CASE,
      useFactory: (orderRepository: OrderRepositoryPort, paymentGateway: PaymentGatewayPort) =>
        new CreateOrderService(orderRepository, paymentGateway),
      inject: [ORDER_REPOSITORY, PAYMENT_GATEWAY],
    },
    {
      provide: GET_ORDER_USE_CASE,
      useFactory: (orderRepository: OrderRepositoryPort) => new GetOrderService(orderRepository),
      inject: [ORDER_REPOSITORY],
    },
  ],
})
export class OrderModule {}
