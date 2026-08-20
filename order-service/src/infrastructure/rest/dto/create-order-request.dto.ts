import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsPositive, IsString, MaxLength } from 'class-validator';

const TEXT_MAX_LENGTH = 255;
const AMOUNT_MAX_DECIMAL_PLACES = 2;

export class CreateOrderRequestDto {
  @ApiProperty({ example: 'Ada Lovelace', maxLength: TEXT_MAX_LENGTH })
  @IsString()
  @IsNotEmpty()
  @MaxLength(TEXT_MAX_LENGTH)
  customerName!: string;

  @ApiProperty({ example: 'Annual subscription', maxLength: TEXT_MAX_LENGTH })
  @IsString()
  @IsNotEmpty()
  @MaxLength(TEXT_MAX_LENGTH)
  description!: string;

  @ApiProperty({ example: 800000 })
  @IsNumber({ maxDecimalPlaces: AMOUNT_MAX_DECIMAL_PLACES })
  @IsPositive()
  amount!: number;
}
