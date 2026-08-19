package com.technicaltest.payment.domain.policy;

import com.technicaltest.payment.domain.model.PaymentStatus;

import java.math.BigDecimal;

public class PaymentApprovalPolicy {

    private static final BigDecimal APPROVAL_THRESHOLD = new BigDecimal("1000000");

    public PaymentStatus decide(BigDecimal amount) {
        return amount.compareTo(APPROVAL_THRESHOLD) <= 0 ? PaymentStatus.APPROVED : PaymentStatus.REJECTED;
    }
}
