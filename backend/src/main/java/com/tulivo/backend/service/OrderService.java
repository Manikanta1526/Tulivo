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

import com.tulivo.backend.dto.AdminOrderResponse;
import com.tulivo.backend.dto.OrderDetailsResponse;
import com.tulivo.backend.model.CustomerOrder;
import com.tulivo.backend.model.OrderItem;
import com.tulivo.backend.model.Product;
import com.tulivo.backend.repository.CustomerOrderRepository;
import com.tulivo.backend.repository.ProductRepository;

@Service
public class OrderService {

    private static final Set<String> VALID_STATUSES = Set.of(
        "PLACED",
        "APPROVED",
        "DISPATCHED",
        "DELIVERED",
        "CANCELLED"
    );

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
        return placeOrder(
            customerName,
            phone,
            email,
            null,
            deliveryAddress,
            paymentMethod,
            requestedItems
        );
    }

    @Transactional
    public CustomerOrder placeOrder(
            String customerName,
            String phone,
            String email,
            String accountEmail,
            String deliveryAddress,
            String paymentMethod,
            List<OrderRequestItem> requestedItems) {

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

        if (paymentMethod == null || !paymentMethod.equalsIgnoreCase("COD")) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Only Cash on Delivery is currently supported");
        }

        Set<String> uniqueItems = new HashSet<>();

        CustomerOrder order = new CustomerOrder();
        order.setCustomerName(customerName.trim());
        order.setPhone(phone);
        order.setEmail(email == null || email.isBlank() ? null : email.trim());
        order.setAccountEmail(
            accountEmail == null || accountEmail.isBlank()
                ? null
                : accountEmail.trim().toLowerCase()
        );
        order.setDeliveryAddress(deliveryAddress.trim());
        order.setPaymentMethod("COD");
        order.setStatus("PLACED");
        order.setCreatedAt(LocalDateTime.now());
        order.setUpdatedAt(order.getCreatedAt());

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
                        "Selected color is unavailable for " + product.getName());
                }
            }

            if (product.getStockQuantity() == null
                    || product.getStockQuantity() < requestedItem.getQuantity()) {
                throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Insufficient stock for " + product.getName());
            }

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

            product.setStockQuantity(
                product.getStockQuantity() - requestedItem.getQuantity());
        }

        order.setTotalAmount(totalAmount);

        return customerOrderRepository.save(order);
    }

    @Transactional(readOnly = true)
    public List<OrderDetailsResponse> getOrdersForCustomer(String email) {
        if (email == null || email.isBlank()) {
            return List.of();
        }
        String normalized = email.trim().toLowerCase();
        return customerOrderRepository
            .findByAccountEmailIgnoreCaseOrEmailIgnoreCaseOrderByCreatedAtDesc(
                normalized, normalized)
            .stream()
            .map(this::toOrderDetailsResponse)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<AdminOrderResponse> getAllOrdersForAdmin() {
        return customerOrderRepository
            .findAllByOrderByCreatedAtDesc()
            .stream()
            .map(this::toAdminOrderResponse)
            .toList();
    }

    @Transactional
    public AdminOrderResponse approveOrder(Long orderId) {
        CustomerOrder order = customerOrderRepository.findById(orderId)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Order not found: " + orderId));

        if ("CANCELLED".equalsIgnoreCase(order.getStatus())) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Cancelled orders cannot be approved.");
        }

        order.setStatus("APPROVED");
        order.setUpdatedAt(LocalDateTime.now());
        return toAdminOrderResponse(customerOrderRepository.save(order));
    }

    @Transactional
    public AdminOrderResponse dispatchOrder(Long orderId, String dispatchId) {
        if (dispatchId == null || dispatchId.isBlank()) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Dispatch ID is required.");
        }

        CustomerOrder order = customerOrderRepository.findById(orderId)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Order not found: " + orderId));

        if ("CANCELLED".equalsIgnoreCase(order.getStatus())) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Cancelled orders cannot be dispatched.");
        }

        order.setDispatchId(dispatchId.trim());
        order.setStatus("DISPATCHED");
        order.setUpdatedAt(LocalDateTime.now());
        return toAdminOrderResponse(customerOrderRepository.save(order));
    }

    @Transactional
    public AdminOrderResponse updateOrderStatus(
            Long orderId,
            String status,
            String dispatchId) {
        if (status == null || status.isBlank()) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Order status is required.");
        }

        String normalizedStatus = status.trim().toUpperCase();
        if (!VALID_STATUSES.contains(normalizedStatus)) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Unsupported order status: " + status);
        }

        CustomerOrder order = customerOrderRepository.findById(orderId)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Order not found: " + orderId));

        if (dispatchId != null && !dispatchId.isBlank()) {
            order.setDispatchId(dispatchId.trim());
        }

        if ("DISPATCHED".equals(normalizedStatus)
                && (order.getDispatchId() == null || order.getDispatchId().isBlank())) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Please enter a dispatch ID before marking as dispatched.");
        }

        order.setStatus(normalizedStatus);
        order.setUpdatedAt(LocalDateTime.now());
        return toAdminOrderResponse(customerOrderRepository.save(order));
    }

    public OrderDetailsResponse toOrderDetailsResponse(CustomerOrder order) {
        List<OrderDetailsResponse.ItemDetails> items = order.getItems()
            .stream()
            .map(item -> new OrderDetailsResponse.ItemDetails(
                item.getProductName(),
                item.getSelectedColor(),
                item.getQuantity(),
                item.getUnitPrice(),
                item.getLineTotal()))
            .toList();

        return new OrderDetailsResponse(
            order.getId(),
            order.getCustomerName(),
            order.getStatus(),
            order.getDispatchId(),
            order.getTotalAmount(),
            order.getPaymentMethod(),
            order.getCreatedAt(),
            order.getUpdatedAt(),
            items
        );
    }

    public AdminOrderResponse toAdminOrderResponse(CustomerOrder order) {
        List<OrderDetailsResponse.ItemDetails> items = order.getItems()
            .stream()
            .map(item -> new OrderDetailsResponse.ItemDetails(
                item.getProductName(),
                item.getSelectedColor(),
                item.getQuantity(),
                item.getUnitPrice(),
                item.getLineTotal()))
            .toList();

        return new AdminOrderResponse(
            order.getId(),
            order.getCustomerName(),
            order.getPhone(),
            order.getEmail(),
            order.getAccountEmail(),
            order.getDeliveryAddress(),
            order.getStatus(),
            order.getDispatchId(),
            order.getTotalAmount(),
            order.getPaymentMethod(),
            order.getCreatedAt(),
            order.getUpdatedAt(),
            items
        );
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
