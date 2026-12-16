package com.tulivo.backend.controller;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.tulivo.backend.dto.OrderDetailsResponse;
import com.tulivo.backend.dto.OrderRequest;
import com.tulivo.backend.dto.OrderResponse;
import com.tulivo.backend.model.CustomerOrder;
import com.tulivo.backend.repository.CustomerOrderRepository;
import com.tulivo.backend.service.OrderService;
import com.tulivo.backend.service.OrderService.OrderRequestItem;

@RestController
@RequestMapping("/api/orders")
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
public class OrderController {

    private final OrderService orderService;
    private final CustomerOrderRepository customerOrderRepository;

    public OrderController(
            OrderService orderService,
            CustomerOrderRepository customerOrderRepository) {
        this.orderService = orderService;
        this.customerOrderRepository = customerOrderRepository;
    }

    @GetMapping("/my")
    @Transactional(readOnly = true)
    public ResponseEntity<List<OrderDetailsResponse>> getMyOrders(
            Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new ResponseStatusException(
                HttpStatus.UNAUTHORIZED, "Please sign in to view your orders."
            );
        }

        return ResponseEntity.ok(
            orderService.getOrdersForCustomer(authentication.getName())
        );
    }

    @GetMapping("/{orderId}")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getOrderByIdAndPhone(
            @PathVariable Long orderId,
            @RequestParam String phone) {

        Optional<CustomerOrder> orderOptional =
            customerOrderRepository.findByIdAndPhone(orderId, phone);

        if (orderOptional.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of(
                    "message",
                    "No order found with that order ID and phone number."
                ));
        }

        return ResponseEntity.ok(
            orderService.toOrderDetailsResponse(orderOptional.get())
        );
    }

    @PostMapping
    public ResponseEntity<OrderResponse> placeOrder(
            @RequestBody OrderRequest request,
            Authentication authentication) {

        if (request == null) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Order details are required");
        }

        List<OrderRequestItem> items = null;

        if (request.getItems() != null) {
            items = request.getItems().stream()
                .map(item -> {
                    if (item == null) {
                        return null;
                    }

                    OrderRequestItem orderItem = new OrderRequestItem();
                    orderItem.setProductId(item.getProductId());
                    orderItem.setQuantity(item.getQuantity());
                    orderItem.setSelectedColor(item.getSelectedColor());
                    return orderItem;
                })
                .toList();
        }

        String accountEmail =
            (authentication != null && authentication.isAuthenticated())
                ? authentication.getName()
                : null;

        CustomerOrder savedOrder = orderService.placeOrder(
            request.getCustomerName(),
            request.getPhone(),
            request.getEmail(),
            accountEmail,
            request.getDeliveryAddress(),
            request.getPaymentMethod(),
            items
        );

        OrderResponse response = new OrderResponse(
            savedOrder.getId(),
            savedOrder.getStatus(),
            savedOrder.getDispatchId(),
            savedOrder.getTotalAmount(),
            savedOrder.getPaymentMethod(),
            savedOrder.getCreatedAt()
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
}
