package com.technicaltest.payment.infrastructure.config;

import com.technicaltest.payment.application.usecase.GetPaymentService;
import com.technicaltest.payment.application.usecase.ProcessPaymentService;
import com.technicaltest.payment.domain.policy.PaymentApprovalPolicy;
import com.technicaltest.payment.domain.port.in.GetPaymentUseCase;
import com.technicaltest.payment.domain.port.in.ProcessPaymentUseCase;
import com.technicaltest.payment.domain.port.out.PaymentRepositoryPort;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.inject.Produces;

@ApplicationScoped
public class UseCaseProducer {

    @Produces
    @ApplicationScoped
    public PaymentApprovalPolicy paymentApprovalPolicy() {
        return new PaymentApprovalPolicy();
    }

    @Produces
    @ApplicationScoped
    public ProcessPaymentUseCase processPaymentUseCase(PaymentRepositoryPort paymentRepository, PaymentApprovalPolicy approvalPolicy) {
        return new ProcessPaymentService(paymentRepository, approvalPolicy);
    }

    @Produces
    @ApplicationScoped
    public GetPaymentUseCase getPaymentUseCase(PaymentRepositoryPort paymentRepository) {
        return new GetPaymentService(paymentRepository);
    }
}
