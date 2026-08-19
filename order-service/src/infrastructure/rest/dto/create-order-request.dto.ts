import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsPositive, IsString } from 'class-validator';

export class CreateOrderRequestDto {
  @ApiProperty({ example: 'Ada Lovelace' })
  @IsString()
  @IsNotEmpty()
  customerName!: string;

  @ApiProperty({ example: 'Annual subscription' })
  @IsString()
  @IsNotEmpty()
  description!: string;

  @ApiProperty({ example: 800000 })
  @IsNumber()
  @IsPositive()
  amount!: number;
}
