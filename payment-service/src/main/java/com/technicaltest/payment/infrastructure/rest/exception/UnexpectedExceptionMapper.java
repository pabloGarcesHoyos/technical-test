package com.technicaltest.payment.infrastructure.rest.exception;

import com.technicaltest.payment.infrastructure.rest.dto.ErrorResponse;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.ext.ExceptionMapper;
import jakarta.ws.rs.ext.Provider;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Map;

@Provider
public class UnexpectedExceptionMapper implements ExceptionMapper<Exception> {

    private static final String CODE = "INTERNAL_ERROR";
    private static final String MESSAGE = "An unexpected error occurred";

    private static final Map<Integer, String> CODE_BY_HTTP_STATUS = Map.of(
            Response.Status.NOT_FOUND.getStatusCode(), "NOT_FOUND",
            Response.Status.METHOD_NOT_ALLOWED.getStatusCode(), "METHOD_NOT_ALLOWED");

    @Override
    public Response toResponse(Exception exception) {
        String timestamp = Instant.now().truncatedTo(ChronoUnit.MILLIS).toString();

        if (exception instanceof WebApplicationException webApplicationException) {
            int status = webApplicationException.getResponse().getStatus();
            if (status < Response.Status.INTERNAL_SERVER_ERROR.getStatusCode()) {
                return Response.status(status)
                        .entity(new ErrorResponse(codeForStatus(status), webApplicationException.getMessage(), timestamp))
                        .build();
            }
        }

        return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                .entity(new ErrorResponse(CODE, MESSAGE, timestamp))
                .build();
    }

    private String codeForStatus(int status) {
        return CODE_BY_HTTP_STATUS.getOrDefault(status, "HTTP_" + status);
    }
}
