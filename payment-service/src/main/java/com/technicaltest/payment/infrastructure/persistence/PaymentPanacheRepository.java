package com.technicaltest.payment.infrastructure.persistence;

import com.technicaltest.payment.infrastructure.persistence.entity.PaymentEntity;
import io.quarkus.hibernate.orm.panache.PanacheRepositoryBase;
import jakarta.enterprise.context.ApplicationScoped;

import java.util.UUID;

@ApplicationScoped
public class PaymentPanacheRepository implements PanacheRepositoryBase<PaymentEntity, UUID> {
}
