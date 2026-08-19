package com.technicaltest.payment.domain.port.in;

import com.technicaltest.payment.domain.model.Payment;

import java.util.UUID;

public interface GetPaymentUseCase {

    Payment execute(UUID id);
}
