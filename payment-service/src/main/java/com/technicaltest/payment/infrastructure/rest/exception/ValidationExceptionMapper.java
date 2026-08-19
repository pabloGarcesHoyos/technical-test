package com.technicaltest.payment.infrastructure.rest.exception;

import com.technicaltest.payment.infrastructure.rest.dto.ErrorResponse;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.ConstraintViolationException;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.ext.ExceptionMapper;
import jakarta.ws.rs.ext.Provider;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.stream.Collectors;

@Provider
public class ValidationExceptionMapper implements ExceptionMapper<ConstraintViolationException> {

    private static final String CODE = "INVALID_PAYMENT";

    @Override
    public Response toResponse(ConstraintViolationException exception) {
        ErrorResponse body = new ErrorResponse(
                CODE,
                buildMessage(exception),
                Instant.now().truncatedTo(ChronoUnit.MILLIS).toString());
        return Response.status(Response.Status.BAD_REQUEST).entity(body).build();
    }

    private String buildMessage(ConstraintViolationException exception) {
        return exception.getConstraintViolations().stream()
                .map(this::describe)
                .sorted()
                .collect(Collectors.joining(", "));
    }

    private String describe(ConstraintViolation<?> violation) {
        return fieldName(violation) + " " + violation.getMessage();
    }

    private String fieldName(ConstraintViolation<?> violation) {
        String path = violation.getPropertyPath().toString();
        int lastSeparator = path.lastIndexOf('.');
        return lastSeparator < 0 ? path : path.substring(lastSeparator + 1);
    }
}
