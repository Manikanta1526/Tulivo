package com.tulivo.backend.controller;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.tulivo.backend.dto.AdminOrderResponse;
import com.tulivo.backend.dto.AdminProductRequest;
import com.tulivo.backend.dto.DispatchOrderRequest;
import com.tulivo.backend.dto.MessageResponse;
import com.tulivo.backend.dto.UpdateOrderStatusRequest;
import com.tulivo.backend.model.Product;
import com.tulivo.backend.service.OrderService;
import com.tulivo.backend.service.ProductService;

@RestController
@RequestMapping("/api/admin")
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
public class AdminController {

    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/webp",
        "image/gif"
    );

    private final OrderService orderService;
    private final ProductService productService;
    private final Path uploadDir;

    public AdminController(
            OrderService orderService,
            ProductService productService,
            @Value("${tulivo.upload.dir:uploads}") String uploadDir) {
        this.orderService = orderService;
        this.productService = productService;
        this.uploadDir = Paths.get(uploadDir).toAbsolutePath().normalize();
    }

    // ---------- Orders ----------

    @GetMapping("/orders")
    public List<AdminOrderResponse> getAllOrders() {
        return orderService.getAllOrdersForAdmin();
    }

    @PatchMapping("/orders/{id}/approve")
    public AdminOrderResponse approveOrder(@PathVariable Long id) {
        return orderService.approveOrder(id);
    }

    @PatchMapping("/orders/{id}/dispatch")
    public AdminOrderResponse dispatchOrder(
            @PathVariable Long id,
            @RequestBody DispatchOrderRequest request) {
        if (request == null) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Dispatch ID is required."
            );
        }
        return orderService.dispatchOrder(id, request.dispatchId());
    }

    @PatchMapping("/orders/{id}/status")
    public AdminOrderResponse updateOrderStatus(
            @PathVariable Long id,
            @RequestBody UpdateOrderStatusRequest request) {
        if (request == null) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Order status payload is required."
            );
        }
        return orderService.updateOrderStatus(
            id,
            request.status(),
            request.dispatchId()
        );
    }

    // ---------- Products ----------

    @GetMapping("/products")
    public List<Product> getAllProducts() {
        return productService.getAllProducts();
    }

    @PostMapping("/products")
    public ResponseEntity<Product> createProduct(
            @RequestBody AdminProductRequest request) {
        Product created = productService.createProduct(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PatchMapping("/products/{id}")
    public Product updateProduct(
            @PathVariable Long id,
            @RequestBody AdminProductRequest request) {
        return productService.updateProduct(id, request);
    }

    @DeleteMapping("/products/{id}")
    public ResponseEntity<MessageResponse> deleteProduct(@PathVariable Long id) {
        productService.deleteProduct(id);
        return ResponseEntity.ok(
            new MessageResponse("Product deleted successfully.")
        );
    }

    // ---------- Image Upload ----------

    @PostMapping("/uploads")
    public ResponseEntity<Map<String, String>> uploadImage(
            @RequestParam("file") MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Please choose an image file to upload."
            );
        }

        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_CONTENT_TYPES.contains(contentType.toLowerCase())) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Only JPG, PNG, WEBP, or GIF images are supported."
            );
        }

        String extension = switch (contentType.toLowerCase()) {
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            case "image/gif" -> ".gif";
            default -> ".jpg";
        };

        String filename = UUID.randomUUID() + extension;

        try {
            Files.createDirectories(uploadDir);
            Path target = uploadDir.resolve(filename).normalize();
            if (!target.startsWith(uploadDir)) {
                throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Invalid upload path."
                );
            }
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException ex) {
            throw new ResponseStatusException(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "Could not store uploaded image."
            );
        }

        return ResponseEntity.status(HttpStatus.CREATED)
            .body(Map.of("url", "/api/uploads/" + filename));
    }
}
