package com.technicaltest.payment.domain.model;

import com.technicaltest.payment.domain.exception.InvalidPaymentException;
import com.technicaltest.payment.domain.policy.PaymentApprovalPolicy;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public final class Payment {

    private final UUID id;
    private final UUID orderId;
    private final BigDecimal amount;
    private final PaymentStatus status;
    private final Instant createdAt;

    private Payment(UUID id, UUID orderId, BigDecimal amount, PaymentStatus status, Instant createdAt) {
        this.id = id;
        this.orderId = orderId;
        this.amount = amount;
        this.status = status;
        this.createdAt = createdAt;
    }

    public static Payment evaluate(UUID orderId, BigDecimal amount, PaymentApprovalPolicy policy) {
        if (orderId == null) {
            throw new InvalidPaymentException("Payment order id is required");
        }
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new InvalidPaymentException("Payment amount must be greater than zero");
        }
        return new Payment(UUID.randomUUID(), orderId, amount, policy.decide(amount), Instant.now());
    }

    public static Payment restore(UUID id, UUID orderId, BigDecimal amount, PaymentStatus status, Instant createdAt) {
        return new Payment(id, orderId, amount, status, createdAt);
    }

    public UUID getId() {
        return id;
    }

    public UUID getOrderId() {
        return orderId;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public PaymentStatus getStatus() {
        return status;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
