package com.technicaltest.payment.domain.port.in;

import java.math.BigDecimal;
import java.util.UUID;

public record ProcessPaymentCommand(UUID orderId, BigDecimal amount) {
}
