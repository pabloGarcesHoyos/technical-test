package com.technicaltest.payment.domain.exception;

public class InvalidPaymentException extends DomainException {

    private static final String CODE = "INVALID_PAYMENT";

    public InvalidPaymentException(String message) {
        super(CODE, message);
    }
}
