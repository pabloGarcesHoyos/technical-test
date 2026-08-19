import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import type { CreateOrderUseCase } from '../../domain/port/in/create-order.use-case';
import type { GetOrderUseCase } from '../../domain/port/in/get-order.use-case';
import { CREATE_ORDER_USE_CASE, GET_ORDER_USE_CASE } from '../config/tokens';
import { CreateOrderRequestDto } from './dto/create-order-request.dto';
import { ErrorResponseDto } from './dto/error-response.dto';
import { OrderResponseDto } from './dto/order-response.dto';
import { OrderRestMapper } from './mapper/order-rest.mapper';

@Controller('orders')
export class OrderController {
  constructor(
    @Inject(CREATE_ORDER_USE_CASE) private readonly createOrderUseCase: CreateOrderUseCase,
    @Inject(GET_ORDER_USE_CASE) private readonly getOrderUseCase: GetOrderUseCase,
    private readonly restMapper: OrderRestMapper,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create an order and request its payment' })
  @ApiResponse({ status: HttpStatus.CREATED, type: OrderResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, type: ErrorResponseDto })
  async createOrder(@Body() request: CreateOrderRequestDto): Promise<OrderResponseDto> {
    const order = await this.createOrderUseCase.execute(this.restMapper.toCommand(request));
    return this.restMapper.toResponse(order);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an order by its identifier' })
  @ApiResponse({ status: HttpStatus.OK, type: OrderResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, type: ErrorResponseDto })
  async getOrder(@Param('id', ParseUUIDPipe) id: string): Promise<OrderResponseDto> {
    const order = await this.getOrderUseCase.execute(id);
    return this.restMapper.toResponse(order);
  }
}
