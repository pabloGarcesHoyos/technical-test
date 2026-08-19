package com.technicaltest.payment.infrastructure.rest.exception;

import com.technicaltest.payment.infrastructure.rest.dto.ErrorResponse;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.ext.ExceptionMapper;
import jakarta.ws.rs.ext.Provider;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Provider
public class UnexpectedExceptionMapper implements ExceptionMapper<Exception> {

    private static final String CODE = "INTERNAL_ERROR";
    private static final String MESSAGE = "An unexpected error occurred";

    @Override
    public Response toResponse(Exception exception) {
        ErrorResponse body = new ErrorResponse(
                CODE,
                MESSAGE,
                Instant.now().truncatedTo(ChronoUnit.MILLIS).toString());
        return Response.status(Response.Status.INTERNAL_SERVER_ERROR).entity(body).build();
    }
}
