package com.tulivo.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record AdminOrderResponse(
        Long orderId,
        String customerName,
        String phone,
        String email,
        String accountEmail,
        String deliveryAddress,
        String status,
        String dispatchId,
        BigDecimal totalAmount,
        String paymentMethod,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        List<OrderDetailsResponse.ItemDetails> items
) {
}
