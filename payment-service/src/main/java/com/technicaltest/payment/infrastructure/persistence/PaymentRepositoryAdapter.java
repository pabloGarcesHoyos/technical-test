package com.technicaltest.payment.infrastructure.persistence;

import com.technicaltest.payment.domain.model.Payment;
import com.technicaltest.payment.domain.port.out.PaymentRepositoryPort;
import com.technicaltest.payment.infrastructure.persistence.entity.PaymentEntity;
import com.technicaltest.payment.infrastructure.persistence.mapper.PaymentPersistenceMapper;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.transaction.Transactional;

import java.util.Optional;
import java.util.UUID;

@ApplicationScoped
public class PaymentRepositoryAdapter implements PaymentRepositoryPort {

    private final PaymentPanacheRepository panacheRepository;
    private final PaymentPersistenceMapper persistenceMapper;

    public PaymentRepositoryAdapter(PaymentPanacheRepository panacheRepository, PaymentPersistenceMapper persistenceMapper) {
        this.panacheRepository = panacheRepository;
        this.persistenceMapper = persistenceMapper;
    }

    @Override
    @Transactional
    public Payment save(Payment payment) {
        PaymentEntity entity = persistenceMapper.toEntity(payment);
        panacheRepository.persist(entity);
        return persistenceMapper.toDomain(entity);
    }

    @Override
    public Optional<Payment> findById(UUID id) {
        return panacheRepository.findByIdOptional(id).map(persistenceMapper::toDomain);
    }
}
