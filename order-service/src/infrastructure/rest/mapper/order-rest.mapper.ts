import { Injectable } from '@nestjs/common';
import { Order } from '../../../domain/model/order';
import { CreateOrderCommand } from '../../../domain/port/in/create-order.use-case';
import { CreateOrderRequestDto } from '../dto/create-order-request.dto';
import { OrderResponseDto } from '../dto/order-response.dto';

@Injectable()
export class OrderRestMapper {
  toCommand(request: CreateOrderRequestDto): CreateOrderCommand {
    return {
      customerName: request.customerName,
      description: request.description,
      amount: request.amount,
    };
  }

  toResponse(order: Order): OrderResponseDto {
    return new OrderResponseDto(
      order.id,
      order.customerName,
      order.description,
      order.amount,
      order.status,
      order.createdAt.toISOString(),
    );
  }
}
