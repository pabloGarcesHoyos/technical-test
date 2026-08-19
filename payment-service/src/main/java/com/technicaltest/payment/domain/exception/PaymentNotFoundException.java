package com.technicaltest.payment.domain.exception;

import java.util.UUID;

public class PaymentNotFoundException extends DomainException {

    private static final String CODE = "PAYMENT_NOT_FOUND";

    public PaymentNotFoundException(UUID id) {
        super(CODE, "Payment " + id + " was not found");
    }
}
