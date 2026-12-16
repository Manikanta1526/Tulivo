package com.tulivo.backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.tulivo.backend.model.CustomerOrder;

public interface CustomerOrderRepository
        extends JpaRepository<CustomerOrder, Long> {

    Optional<CustomerOrder> findByIdAndPhone(Long id, String phone);

    List<CustomerOrder> findAllByOrderByCreatedAtDesc();

    List<CustomerOrder> findByAccountEmailIgnoreCaseOrEmailIgnoreCaseOrderByCreatedAtDesc(
        String accountEmail,
        String email
    );
}
