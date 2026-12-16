package com.example.customerservice;

import com.example.customerservice.entities.Customer;
import com.example.customerservice.repository.CustomerRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

@Component
public class DataInit implements CommandLineRunner {
    private final CustomerRepository repository;

    public DataInit(CustomerRepository repository) { this.repository = repository; }

    @Override
    public void run(String... args) {
        repository.save(new Customer(null, "Mohamed", "mohamed@example.com"));
        repository.save(new Customer(null, "Imane", "imane@example.com"));
    }
}
