import {
  ArgumentsHost,
  BadRequestException,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { Response } from 'express';
import { DomainError } from '../../../domain/error/domain.error';
import { ErrorResponseDto } from '../dto/error-response.dto';

const INTERNAL_ERROR_CODE = 'INTERNAL_ERROR';
const INTERNAL_ERROR_MESSAGE = 'An unexpected error occurred';
const VALIDATION_ERROR_CODE = 'INVALID_ORDER';

const STATUS_BY_DOMAIN_CODE: Record<string, HttpStatus> = {
  INVALID_ORDER: HttpStatus.BAD_REQUEST,
  ORDER_NOT_FOUND: HttpStatus.NOT_FOUND,
  PAYMENT_GATEWAY_UNAVAILABLE: HttpStatus.SERVICE_UNAVAILABLE,
};

const CODE_BY_HTTP_STATUS: Record<number, string> = {
  [HttpStatus.NOT_FOUND]: 'NOT_FOUND',
  [HttpStatus.METHOD_NOT_ALLOWED]: 'METHOD_NOT_ALLOWED',
};

interface HandledError {
  status: HttpStatus;
  body: ErrorResponseDto;
}

@Catch()
export class DomainExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const handled = this.handle(exception);
    host.switchToHttp().getResponse<Response>().status(handled.status).json(handled.body);
  }

  private handle(exception: unknown): HandledError {
    const timestamp = new Date().toISOString();

    if (exception instanceof DomainError) {
      const status = STATUS_BY_DOMAIN_CODE[exception.code];
      if (status !== undefined) {
        return {
          status,
          body: new ErrorResponseDto(exception.code, exception.message, timestamp),
        };
      }
    }

    if (exception instanceof BadRequestException) {
      return {
        status: HttpStatus.BAD_REQUEST,
        body: new ErrorResponseDto(
          VALIDATION_ERROR_CODE,
          this.describeValidationFailure(exception),
          timestamp,
        ),
      };
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      return {
        status,
        body: new ErrorResponseDto(this.codeForStatus(status), exception.message, timestamp),
      };
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      body: new ErrorResponseDto(INTERNAL_ERROR_CODE, INTERNAL_ERROR_MESSAGE, timestamp),
    };
  }

  private codeForStatus(status: number): string {
    return CODE_BY_HTTP_STATUS[status] ?? `HTTP_${status}`;
  }

  private describeValidationFailure(exception: BadRequestException): string {
    const payload = exception.getResponse();

    if (typeof payload === 'object' && payload !== null && 'message' in payload) {
      const message = (payload as { message: unknown }).message;
      if (Array.isArray(message)) {
        return message.join(', ');
      }
      if (typeof message === 'string') {
        return message;
      }
    }

    return exception.message;
  }
}
