
package com.tulivo.backend.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.tulivo.backend.model.CustomerOrder;
import com.tulivo.backend.model.OrderItem;
import com.tulivo.backend.model.Product;
import com.tulivo.backend.repository.CustomerOrderRepository;
import com.tulivo.backend.repository.ProductRepository;

@Service
public class OrderService {

    private final CustomerOrderRepository customerOrderRepository;
    private final ProductRepository productRepository;

    public OrderService(
            CustomerOrderRepository customerOrderRepository,
            ProductRepository productRepository) {
        this.customerOrderRepository = customerOrderRepository;
        this.productRepository = productRepository;
    }

    @Transactional
    public CustomerOrder placeOrder(
            String customerName,
            String phone,
            String email,
            String deliveryAddress,
            String paymentMethod,
            List<OrderRequestItem> requestedItems) {

        // Validate customer details.
        if (customerName == null || customerName.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Customer name is required");
        }

        if (phone == null || !phone.matches("[0-9]{10}")) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Enter a valid 10-digit phone number");
        }

        if (deliveryAddress == null || deliveryAddress.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Delivery address is required");
        }

        if (requestedItems == null || requestedItems.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Your cart is empty");
        }

        if (paymentMethod == null
                || !paymentMethod.equalsIgnoreCase("COD")) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only Cash on Delivery is currently supported");
        }

        // Prevent duplicate product/color entries in one request.
        Set<String> uniqueItems = new HashSet<>();

        CustomerOrder order = new CustomerOrder();
        order.setCustomerName(customerName.trim());
        order.setPhone(phone);
        order.setEmail(email == null || email.isBlank() ? null : email.trim());
        order.setDeliveryAddress(deliveryAddress.trim());
        order.setPaymentMethod("COD");
        order.setStatus("PLACED");
        order.setCreatedAt(LocalDateTime.now());

        BigDecimal totalAmount = BigDecimal.ZERO;

        for (OrderRequestItem requestedItem : requestedItems) {

            if (requestedItem == null
                    || requestedItem.getProductId() == null
                    || requestedItem.getQuantity() == null
                    || requestedItem.getQuantity() < 1) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Invalid order item");
            }

            String selectedColor = requestedItem.getSelectedColor();

            String uniqueKey = requestedItem.getProductId()
                    + "::"
                    + (selectedColor == null ? "" : selectedColor.trim());

            if (!uniqueItems.add(uniqueKey)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Duplicate product/color entries are not allowed");
            }

            Product product = productRepository
                    .findById(requestedItem.getProductId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Product not found: " + requestedItem.getProductId()));

            // Validate that the requested color belongs to the product.
            String availableColors = product.getAvailableColors();

            if (selectedColor != null && !selectedColor.isBlank()) {
                boolean colorExists = availableColors != null
                        && List.of(availableColors.split(","))
                                .stream()
                                .map(String::trim)
                                .anyMatch(color ->
                                        color.equalsIgnoreCase(selectedColor.trim()));

                if (!colorExists) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Selected color is unavailable for "
                                    + product.getName());
                }
            }

            // Validate stock.
            if (product.getStockQuantity() == null
                    || product.getStockQuantity() < requestedItem.getQuantity()) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Insufficient stock for " + product.getName());
            }

            // Always use the price stored in the database.
            BigDecimal unitPrice = product.getPrice();
            BigDecimal lineTotal = unitPrice.multiply(
                    BigDecimal.valueOf(requestedItem.getQuantity()));

            OrderItem orderItem = new OrderItem();
            orderItem.setProduct(product);
            orderItem.setProductName(product.getName());
            orderItem.setSelectedColor(
                    selectedColor == null || selectedColor.isBlank()
                            ? null
                            : selectedColor.trim());
            orderItem.setQuantity(requestedItem.getQuantity());
            orderItem.setUnitPrice(unitPrice);
            orderItem.setLineTotal(lineTotal);

            order.addItem(orderItem);

            totalAmount = totalAmount.add(lineTotal);

            // Reserve the ordered quantity by reducing stock.
            product.setStockQuantity(
                    product.getStockQuantity() - requestedItem.getQuantity());
        }

        order.setTotalAmount(totalAmount);

        // Cascade saves the associated order items as well.
        return customerOrderRepository.save(order);
    }

    public static class OrderRequestItem {

        private Long productId;
        private Integer quantity;
        private String selectedColor;

        public OrderRequestItem() {
        }

        public Long getProductId() {
            return productId;
        }

        public void setProductId(Long productId) {
            this.productId = productId;
        }

        public Integer getQuantity() {
            return quantity;
        }

        public void setQuantity(Integer quantity) {
            this.quantity = quantity;
        }

        public String getSelectedColor() {
            return selectedColor;
        }

        public void setSelectedColor(String selectedColor) {
            this.selectedColor = selectedColor;
        }
    }
}
