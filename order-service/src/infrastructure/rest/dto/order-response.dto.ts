import { ApiProperty } from '@nestjs/swagger';

export class OrderResponseDto {
  @ApiProperty()
  readonly id: string;

  @ApiProperty()
  readonly customerName: string;

  @ApiProperty()
  readonly description: string;

  @ApiProperty()
  readonly amount: number;

  @ApiProperty({ enum: ['PENDING', 'PAID', 'PAYMENT_FAILED'] })
  readonly status: string;

  @ApiProperty()
  readonly createdAt: string;

  constructor(
    id: string,
    customerName: string,
    description: string,
    amount: number,
    status: string,
    createdAt: string,
  ) {
    this.id = id;
    this.customerName = customerName;
    this.description = description;
    this.amount = amount;
    this.status = status;
    this.createdAt = createdAt;
  }
}
