package com.technicaltest.payment.infrastructure.rest.dto;

public record ErrorResponse(String code, String message, String timestamp) {
}
