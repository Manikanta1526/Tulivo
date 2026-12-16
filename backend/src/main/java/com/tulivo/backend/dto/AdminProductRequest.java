package com.tulivo.backend.dto;

import java.math.BigDecimal;

public record AdminProductRequest(
        String name,
        String description,
        String category,
        BigDecimal price,
        String imageUrl,
        String availableColors,
        Integer stockQuantity,
        String label
) {
}
