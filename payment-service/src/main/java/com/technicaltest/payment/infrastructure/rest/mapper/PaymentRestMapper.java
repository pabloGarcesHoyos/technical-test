package com.technicaltest.payment.infrastructure.rest.mapper;

import com.technicaltest.payment.domain.model.Payment;
import com.technicaltest.payment.domain.port.in.ProcessPaymentCommand;
import com.technicaltest.payment.infrastructure.rest.dto.PaymentResponse;
import com.technicaltest.payment.infrastructure.rest.dto.ProcessPaymentRequest;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class PaymentRestMapper {

    public ProcessPaymentCommand toCommand(ProcessPaymentRequest request) {
        return new ProcessPaymentCommand(request.orderId(), request.amount());
    }

    public PaymentResponse toResponse(Payment payment) {
        return new PaymentResponse(payment.getId(), payment.getOrderId(), payment.getStatus().name());
    }
}
