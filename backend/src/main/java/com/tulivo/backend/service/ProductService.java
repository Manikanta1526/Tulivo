package com.tulivo.backend.service;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.tulivo.backend.dto.AdminProductRequest;
import com.tulivo.backend.model.Product;
import com.tulivo.backend.repository.OrderItemRepository;
import com.tulivo.backend.repository.ProductRepository;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final OrderItemRepository orderItemRepository;

    public ProductService(
            ProductRepository productRepository,
            OrderItemRepository orderItemRepository) {
        this.productRepository = productRepository;
        this.orderItemRepository = orderItemRepository;
    }

    public List<Product> getAllProducts() {
        return productRepository.findAll();
    }

    public Optional<Product> getProductById(Long id) {
        return productRepository.findById(id);
    }

    @Transactional
    public Product createProduct(AdminProductRequest request) {
        validateProductRequest(request, true);

        Product product = new Product();
        applyProductFields(product, request);
        return productRepository.save(product);
    }

    @Transactional
    public Product updateProduct(Long id, AdminProductRequest request) {
        if (request == null) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Product update payload is required."
            );
        }

        Product product = productRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Product not found: " + id
            ));

        if (request.name() != null && !request.name().isBlank()) {
            product.setName(request.name().trim());
        }
        if (request.description() != null) {
            product.setDescription(request.description().trim());
        }
        if (request.category() != null && !request.category().isBlank()) {
            product.setCategory(request.category().trim());
        }
        if (request.price() != null) {
            if (request.price().compareTo(BigDecimal.ZERO) <= 0) {
                throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Price must be greater than zero."
                );
            }
            product.setPrice(request.price());
        }
        if (request.imageUrl() != null) {
            product.setImageUrl(request.imageUrl().trim());
        }
        if (request.availableColors() != null) {
            product.setAvailableColors(request.availableColors().trim());
        }
        if (request.stockQuantity() != null) {
            if (request.stockQuantity() < 0) {
                throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Quantity cannot be negative."
                );
            }
            product.setStockQuantity(request.stockQuantity());
        }
        if (request.label() != null) {
            product.setLabel(
                request.label().isBlank() ? null : request.label().trim().toUpperCase()
            );
        }

        return productRepository.save(product);
    }

    @Transactional
    public void deleteProduct(Long id) {
        Product product = productRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Product not found: " + id
            ));

        // Preserve historical order item snapshots while removing the catalog product.
        orderItemRepository.clearProductReference(id);
        productRepository.delete(product);
    }

    private void validateProductRequest(AdminProductRequest request, boolean requireAll) {
        if (request == null) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Product details are required."
            );
        }
        if (requireAll && (request.name() == null || request.name().isBlank())) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Product name is required."
            );
        }
        if (requireAll && (request.category() == null || request.category().isBlank())) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Product category is required."
            );
        }
        if (requireAll && (request.price() == null || request.price().compareTo(BigDecimal.ZERO) <= 0)) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Enter a valid price greater than zero."
            );
        }
        if (requireAll && (request.stockQuantity() == null || request.stockQuantity() < 0)) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Enter a valid stock quantity (0 or more)."
            );
        }
    }

    private void applyProductFields(Product product, AdminProductRequest request) {
        product.setName(request.name().trim());
        product.setDescription(
            request.description() == null || request.description().isBlank()
                ? "Handcrafted Tulivo accessory finished with care."
                : request.description().trim()
        );
        product.setCategory(request.category().trim());
        product.setPrice(request.price());
        product.setImageUrl(
            request.imageUrl() == null || request.imageUrl().isBlank()
                ? null
                : request.imageUrl().trim()
        );
        product.setAvailableColors(
            request.availableColors() == null || request.availableColors().isBlank()
                ? null
                : request.availableColors().trim()
        );
        product.setStockQuantity(request.stockQuantity());
        product.setLabel(
            request.label() == null || request.label().isBlank()
                ? "NEW"
                : request.label().trim().toUpperCase()
        );
    }
}
