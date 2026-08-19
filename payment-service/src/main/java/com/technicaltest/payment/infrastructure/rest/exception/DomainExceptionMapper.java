package com.technicaltest.payment.infrastructure.rest.exception;

import com.technicaltest.payment.domain.exception.DomainException;
import com.technicaltest.payment.infrastructure.rest.dto.ErrorResponse;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.ext.ExceptionMapper;
import jakarta.ws.rs.ext.Provider;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Provider
public class DomainExceptionMapper implements ExceptionMapper<DomainException> {

    private static final String INVALID_PAYMENT = "INVALID_PAYMENT";
    private static final String PAYMENT_NOT_FOUND = "PAYMENT_NOT_FOUND";

    @Override
    public Response toResponse(DomainException exception) {
        Response.Status status = resolveStatus(exception.getCode());
        ErrorResponse body = new ErrorResponse(
                exception.getCode(),
                exception.getMessage(),
                Instant.now().truncatedTo(ChronoUnit.MILLIS).toString());
        return Response.status(status).entity(body).build();
    }

    private Response.Status resolveStatus(String code) {
        if (INVALID_PAYMENT.equals(code)) {
            return Response.Status.BAD_REQUEST;
        }
        if (PAYMENT_NOT_FOUND.equals(code)) {
            return Response.Status.NOT_FOUND;
        }
        return Response.Status.INTERNAL_SERVER_ERROR;
    }
}
