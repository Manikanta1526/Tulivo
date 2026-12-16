package com.tulivo.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record OrderDetailsResponse(
        Long orderId,
        String customerName,
        String status,
        String dispatchId,
        BigDecimal totalAmount,
        String paymentMethod,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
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
