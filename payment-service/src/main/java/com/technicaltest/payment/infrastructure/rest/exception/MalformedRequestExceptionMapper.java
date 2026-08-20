package com.technicaltest.payment.infrastructure.rest.exception;

import com.fasterxml.jackson.databind.exc.MismatchedInputException;
import com.technicaltest.payment.infrastructure.rest.dto.ErrorResponse;
import jakarta.annotation.Priority;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.ext.ExceptionMapper;
import jakarta.ws.rs.ext.Provider;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Provider
@Priority(1)
public class MalformedRequestExceptionMapper implements ExceptionMapper<MismatchedInputException> {

    private static final String CODE = "INVALID_PAYMENT";
    private static final String MESSAGE = "Request body could not be parsed";

    @Override
    public Response toResponse(MismatchedInputException exception) {
        ErrorResponse body = new ErrorResponse(
                CODE,
                MESSAGE,
                Instant.now().truncatedTo(ChronoUnit.MILLIS).toString());
        return Response.status(Response.Status.BAD_REQUEST).entity(body).build();
    }
}
