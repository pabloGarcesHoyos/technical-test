package com.technicaltest.payment.infrastructure.rest.dto;

import java.util.UUID;

public record PaymentResponse(UUID paymentId, UUID orderId, String status) {
}
