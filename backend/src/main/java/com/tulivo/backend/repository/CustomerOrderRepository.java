
package com.tulivo.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import com.tulivo.backend.model.CustomerOrder;



public interface CustomerOrderRepository
        extends JpaRepository<CustomerOrder, Long> {

            Optional<CustomerOrder> findByIdAndPhone(Long id, String phone);
}
