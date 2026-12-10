
package com.tulivo.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import com.tulivo.backend.model.Product;

public interface ProductRepository extends JpaRepository<Product, Long> {
}
