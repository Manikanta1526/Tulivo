package com.tulivo.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record OrderDetailsResponse(
        Long orderId,
        String status,
        BigDecimal totalAmount,
        String paymentMethod,
        LocalDateTime createdAt,
        List<ItemDetails> items
) {
    public record ItemDetails(
            String productName,
            String selectedColor,
            Integer quantity,
            BigDecimal unitPrice,
            BigDecimal lineTotal
    ) {
    }
}