package com.technicaltest.payment.infrastructure.rest;

import com.technicaltest.payment.domain.model.Payment;
import com.technicaltest.payment.domain.port.in.GetPaymentUseCase;
import com.technicaltest.payment.domain.port.in.ProcessPaymentUseCase;
import com.technicaltest.payment.infrastructure.rest.dto.PaymentResponse;
import com.technicaltest.payment.infrastructure.rest.dto.ProcessPaymentRequest;
import com.technicaltest.payment.infrastructure.rest.mapper.PaymentRestMapper;
import jakarta.validation.Valid;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.eclipse.microprofile.openapi.annotations.Operation;
import org.eclipse.microprofile.openapi.annotations.responses.APIResponse;

import java.util.UUID;

@Path("/payments")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class PaymentResource {

    private final ProcessPaymentUseCase processPaymentUseCase;
    private final GetPaymentUseCase getPaymentUseCase;
    private final PaymentRestMapper restMapper;

    public PaymentResource(ProcessPaymentUseCase processPaymentUseCase, GetPaymentUseCase getPaymentUseCase, PaymentRestMapper restMapper) {
        this.processPaymentUseCase = processPaymentUseCase;
        this.getPaymentUseCase = getPaymentUseCase;
        this.restMapper = restMapper;
    }

    @POST
    @Operation(summary = "Process a payment for an order")
    @APIResponse(responseCode = "201", description = "Payment processed")
    @APIResponse(responseCode = "400", description = "Invalid payment request")
    public Response processPayment(@Valid ProcessPaymentRequest request) {
        Payment payment = processPaymentUseCase.execute(restMapper.toCommand(request));
        return Response.status(Response.Status.CREATED).entity(restMapper.toResponse(payment)).build();
    }

    @GET
    @Path("/{id}")
    @Operation(summary = "Get a payment by its identifier")
    @APIResponse(responseCode = "200", description = "Payment found")
    @APIResponse(responseCode = "404", description = "Payment not found")
    public PaymentResponse getPayment(@PathParam("id") UUID id) {
        return restMapper.toResponse(getPaymentUseCase.execute(id));
    }
}
