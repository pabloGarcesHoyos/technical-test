package com.technicaltest.payment.application.usecase;

import com.technicaltest.payment.domain.exception.PaymentNotFoundException;
import com.technicaltest.payment.domain.model.Payment;
import com.technicaltest.payment.domain.port.in.GetPaymentUseCase;
import com.technicaltest.payment.domain.port.out.PaymentRepositoryPort;

import java.util.UUID;

public class GetPaymentService implements GetPaymentUseCase {

    private final PaymentRepositoryPort paymentRepository;

    public GetPaymentService(PaymentRepositoryPort paymentRepository) {
        this.paymentRepository = paymentRepository;
    }

    @Override
    public Payment execute(UUID id) {
        return paymentRepository.findById(id).orElseThrow(() -> new PaymentNotFoundException(id));
    }
}
