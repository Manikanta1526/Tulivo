
package com.tulivo.backend.config;

import com.tulivo.backend.model.AppUser;
import com.tulivo.backend.model.UserRole;
import com.tulivo.backend.repository.AppUserRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class AdminBootstrapConfig {

    @Bean
    CommandLineRunner createInitialAdmin(
            AppUserRepository userRepository,
            PasswordEncoder passwordEncoder,
            @Value("${tulivo.admin.email:}") String adminEmail,
            @Value("${tulivo.admin.password:}") String adminPassword) {

        return args -> {
            if (adminEmail.isBlank() || adminPassword.isBlank()) {
                System.out.println(
                    "Admin bootstrap skipped: admin environment variables are not set."
                );
                return;
            }

            String email = adminEmail.trim().toLowerCase();

            if (userRepository.existsByEmailIgnoreCase(email)) {
                System.out.println(
                    "Admin bootstrap skipped: configured email already exists."
                );
                return;
            }

            if (adminPassword.length() < 12) {
                throw new IllegalStateException(
                    "The initial admin password must contain at least 12 characters."
                );
            }

            AppUser admin = new AppUser();
            admin.setFullName("Tulivo Administrator");
            admin.setEmail(email);
            admin.setPasswordHash(passwordEncoder.encode(adminPassword));
            admin.setRole(UserRole.ADMIN);

            userRepository.save(admin);

            System.out.println("Initial Tulivo admin account created.");
        };
    }
}
