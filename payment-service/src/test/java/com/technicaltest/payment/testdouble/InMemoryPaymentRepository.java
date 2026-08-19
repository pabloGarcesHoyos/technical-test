package com.technicaltest.payment.testdouble;

import com.technicaltest.payment.domain.model.Payment;
import com.technicaltest.payment.domain.port.out.PaymentRepositoryPort;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

public class InMemoryPaymentRepository implements PaymentRepositoryPort {

    private final Map<UUID, Payment> payments = new HashMap<>();

    @Override
    public Payment save(Payment payment) {
        payments.put(payment.getId(), payment);
        return payment;
    }

    @Override
    public Optional<Payment> findById(UUID id) {
        return Optional.ofNullable(payments.get(id));
    }
}
