package com.technicaltest.payment.application.usecase;

import com.technicaltest.payment.domain.model.Payment;
import com.technicaltest.payment.domain.policy.PaymentApprovalPolicy;
import com.technicaltest.payment.domain.port.in.ProcessPaymentCommand;
import com.technicaltest.payment.domain.port.in.ProcessPaymentUseCase;
import com.technicaltest.payment.domain.port.out.PaymentRepositoryPort;

public class ProcessPaymentService implements ProcessPaymentUseCase {

    private final PaymentRepositoryPort paymentRepository;
    private final PaymentApprovalPolicy approvalPolicy;

    public ProcessPaymentService(PaymentRepositoryPort paymentRepository, PaymentApprovalPolicy approvalPolicy) {
        this.paymentRepository = paymentRepository;
        this.approvalPolicy = approvalPolicy;
    }

    @Override
    public Payment execute(ProcessPaymentCommand command) {
        Payment payment = Payment.evaluate(command.orderId(), command.amount(), approvalPolicy);
        return paymentRepository.save(payment);
    }
}
