package com.technicaltest.payment.domain.port.in;

import com.technicaltest.payment.domain.model.Payment;

public interface ProcessPaymentUseCase {

    Payment execute(ProcessPaymentCommand command);
}
