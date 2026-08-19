package com.technicaltest.payment.application.usecase;

import com.technicaltest.payment.domain.exception.InvalidPaymentException;
import com.technicaltest.payment.domain.model.Payment;
import com.technicaltest.payment.domain.model.PaymentStatus;
import com.technicaltest.payment.domain.policy.PaymentApprovalPolicy;
import com.technicaltest.payment.domain.port.in.ProcessPaymentCommand;
import com.technicaltest.payment.testdouble.InMemoryPaymentRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ProcessPaymentServiceTest {

    private InMemoryPaymentRepository paymentRepository;
    private ProcessPaymentService processPaymentService;

    @BeforeEach
    void setUp() {
        paymentRepository = new InMemoryPaymentRepository();
        processPaymentService = new ProcessPaymentService(paymentRepository, new PaymentApprovalPolicy());
    }

    @Test
    void shouldApprovePaymentBelowThreshold() {
        Payment payment = processPaymentService.execute(commandWithAmount(new BigDecimal("800000")));

        assertEquals(PaymentStatus.APPROVED, payment.getStatus());
    }

    @Test
    void shouldRejectPaymentAboveThreshold() {
        Payment payment = processPaymentService.execute(commandWithAmount(new BigDecimal("1500000")));

        assertEquals(PaymentStatus.REJECTED, payment.getStatus());
    }

    @Test
    void shouldApprovePaymentExactlyAtThreshold() {
        Payment payment = processPaymentService.execute(commandWithAmount(new BigDecimal("1000000")));

        assertEquals(PaymentStatus.APPROVED, payment.getStatus());
    }

    @Test
    void shouldRejectPaymentJustAboveThreshold() {
        Payment payment = processPaymentService.execute(commandWithAmount(new BigDecimal("1000000.01")));

        assertEquals(PaymentStatus.REJECTED, payment.getStatus());
    }

    @Test
    void shouldRejectZeroAmount() {
        ProcessPaymentCommand command = commandWithAmount(BigDecimal.ZERO);

        assertThrows(InvalidPaymentException.class, () -> processPaymentService.execute(command));
    }

    @Test
    void shouldRejectNegativeAmount() {
        ProcessPaymentCommand command = commandWithAmount(new BigDecimal("-1"));

        assertThrows(InvalidPaymentException.class, () -> processPaymentService.execute(command));
    }

    @Test
    void shouldRejectNullAmount() {
        ProcessPaymentCommand command = commandWithAmount(null);

        assertThrows(InvalidPaymentException.class, () -> processPaymentService.execute(command));
    }

    @Test
    void shouldRejectNullOrderId() {
        ProcessPaymentCommand command = new ProcessPaymentCommand(null, new BigDecimal("800000"));

        assertThrows(InvalidPaymentException.class, () -> processPaymentService.execute(command));
    }

    @Test
    void shouldPersistProcessedPayment() {
        Payment payment = processPaymentService.execute(commandWithAmount(new BigDecimal("800000")));

        assertTrue(paymentRepository.findById(payment.getId()).isPresent());
    }

    @Test
    void shouldKeepOrderIdFromCommand() {
        UUID orderId = UUID.randomUUID();

        Payment payment = processPaymentService.execute(new ProcessPaymentCommand(orderId, new BigDecimal("800000")));

        assertEquals(orderId, payment.getOrderId());
    }

    private ProcessPaymentCommand commandWithAmount(BigDecimal amount) {
        return new ProcessPaymentCommand(UUID.randomUUID(), amount);
    }
}
