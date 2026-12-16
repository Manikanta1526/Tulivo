package com.tulivo.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class OrderResponse {

    private final Long orderId;
    private final String status;
    private final String dispatchId;
    private final BigDecimal totalAmount;
    private final String paymentMethod;
    private final LocalDateTime createdAt;

    public OrderResponse(
            Long orderId,
            String status,
            String dispatchId,
            BigDecimal totalAmount,
            String paymentMethod,
            LocalDateTime createdAt) {
        this.orderId = orderId;
        this.status = status;
        this.dispatchId = dispatchId;
        this.totalAmount = totalAmount;
        this.paymentMethod = paymentMethod;
        this.createdAt = createdAt;
    }

    public Long getOrderId() {
        return orderId;
    }

    public String getStatus() {
        return status;
    }

    public String getDispatchId() {
        return dispatchId;
    }

    public BigDecimal getTotalAmount() {
        return totalAmount;
    }

    public String getPaymentMethod() {
        return paymentMethod;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
