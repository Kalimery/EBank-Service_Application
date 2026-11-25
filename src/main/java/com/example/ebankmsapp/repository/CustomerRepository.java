
package com.example.ebankmsapp.repository;

import com.example.ebankmsapp.entities.Customer;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CustomerRepository
        extends JpaRepository<Customer, Long> {
}
