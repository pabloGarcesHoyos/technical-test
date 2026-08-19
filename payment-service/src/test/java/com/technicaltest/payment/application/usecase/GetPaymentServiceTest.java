package com.technicaltest.payment.application.usecase;

import com.technicaltest.payment.domain.exception.PaymentNotFoundException;
import com.technicaltest.payment.domain.model.Payment;
import com.technicaltest.payment.domain.model.PaymentStatus;
import com.technicaltest.payment.testdouble.InMemoryPaymentRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class GetPaymentServiceTest {

    private InMemoryPaymentRepository paymentRepository;
    private GetPaymentService getPaymentService;

    @BeforeEach
    void setUp() {
        paymentRepository = new InMemoryPaymentRepository();
        getPaymentService = new GetPaymentService(paymentRepository);
    }

    @Test
    void shouldReturnStoredPaymentWithAllItsFields() {
        UUID id = UUID.randomUUID();
        UUID orderId = UUID.randomUUID();
        BigDecimal amount = new BigDecimal("800000.00");
        Instant createdAt = Instant.parse("2026-08-19T14:32:10.123Z");
        paymentRepository.save(Payment.restore(id, orderId, amount, PaymentStatus.APPROVED, createdAt));

        Payment payment = getPaymentService.execute(id);

        assertAll(
                () -> assertEquals(id, payment.getId()),
                () -> assertEquals(orderId, payment.getOrderId()),
                () -> assertEquals(amount, payment.getAmount()),
                () -> assertEquals(PaymentStatus.APPROVED, payment.getStatus()),
                () -> assertEquals(createdAt, payment.getCreatedAt()));
    }

    @Test
    void shouldFailWhenPaymentDoesNotExist() {
        UUID unknownId = UUID.randomUUID();

        assertThrows(PaymentNotFoundException.class, () -> getPaymentService.execute(unknownId));
    }
}
