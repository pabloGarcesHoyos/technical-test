import { ApiProperty } from '@nestjs/swagger';

export class ErrorResponseDto {
  @ApiProperty()
  readonly code: string;

  @ApiProperty()
  readonly message: string;

  @ApiProperty()
  readonly timestamp: string;

  constructor(code: string, message: string, timestamp: string) {
    this.code = code;
    this.message = message;
    this.timestamp = timestamp;
  }
}
