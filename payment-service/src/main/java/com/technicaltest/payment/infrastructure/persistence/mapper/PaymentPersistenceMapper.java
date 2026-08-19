package com.technicaltest.payment.infrastructure.persistence.mapper;

import com.technicaltest.payment.domain.model.Payment;
import com.technicaltest.payment.infrastructure.persistence.entity.PaymentEntity;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class PaymentPersistenceMapper {

    public PaymentEntity toEntity(Payment payment) {
        PaymentEntity entity = new PaymentEntity();
        entity.setId(payment.getId());
        entity.setOrderId(payment.getOrderId());
        entity.setAmount(payment.getAmount());
        entity.setStatus(payment.getStatus());
        entity.setCreatedAt(payment.getCreatedAt());
        return entity;
    }

    public Payment toDomain(PaymentEntity entity) {
        return Payment.restore(
                entity.getId(),
                entity.getOrderId(),
                entity.getAmount(),
                entity.getStatus(),
                entity.getCreatedAt());
    }
}
