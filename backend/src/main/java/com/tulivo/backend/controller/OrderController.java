
package com.tulivo.backend.controller;

import java.util.List;


import java.util.Map;
import java.util.Optional;


import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import com.tulivo.backend.repository.CustomerOrderRepository;
import com.tulivo.backend.dto.OrderDetailsResponse;
import com.tulivo.backend.dto.OrderRequest;
import com.tulivo.backend.dto.OrderResponse;
import com.tulivo.backend.model.CustomerOrder;
import com.tulivo.backend.service.OrderService;
import com.tulivo.backend.service.OrderService.OrderRequestItem;


@RestController
@RequestMapping("/api/orders")
@CrossOrigin(origins = "http://localhost:5173")
public class OrderController {

    private final OrderService orderService;
    private final CustomerOrderRepository customerOrderRepository;

public OrderController(
        OrderService orderService,
        CustomerOrderRepository customerOrderRepository) {
    this.orderService = orderService;
    this.customerOrderRepository = customerOrderRepository;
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

    CustomerOrder order = orderOptional.get();

    List<OrderDetailsResponse.ItemDetails> items =
            order.getItems().stream()
                    .map(item -> new OrderDetailsResponse.ItemDetails(
                            item.getProductName(),
                            item.getSelectedColor(),
                            item.getQuantity(),
                            item.getUnitPrice(),
                            item.getLineTotal()
                    ))
                    .toList();

    OrderDetailsResponse response = new OrderDetailsResponse(
            order.getId(),
            order.getStatus(),
            order.getTotalAmount(),
            order.getPaymentMethod(),
            order.getCreatedAt(),
            items
    );

    return ResponseEntity.ok(response);
}

    @PostMapping
    public ResponseEntity<OrderResponse> placeOrder(
            @RequestBody OrderRequest request) {

        if (request == null) {
            throw new org.springframework.web.server.ResponseStatusException(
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

        CustomerOrder savedOrder = orderService.placeOrder(
                request.getCustomerName(),
                request.getPhone(),
                request.getEmail(),
                request.getDeliveryAddress(),
                request.getPaymentMethod(),
                items
        );

        OrderResponse response = new OrderResponse(
                savedOrder.getId(),
                savedOrder.getStatus(),
                savedOrder.getTotalAmount(),
                savedOrder.getPaymentMethod(),
                savedOrder.getCreatedAt()
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
}
