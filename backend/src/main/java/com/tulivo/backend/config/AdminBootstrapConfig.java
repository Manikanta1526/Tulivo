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
            @Value("${tulivo.admin.email:maddiralabalasivamanikanta@gmail.com}") String adminEmail,
            @Value("${tulivo.admin.password:Manikanta@7535}") String adminPassword,
            @Value("${tulivo.admin.backup-email:itjnani07@gmail.com}") String backupEmail,
            @Value("${tulivo.admin.backup-password:Manikanta@7535}") String backupPassword) {

        return args -> {
            ensureAdminAccount(
                userRepository,
                passwordEncoder,
                adminEmail,
                adminPassword,
                "Tulivo Primary Admin"
            );

            ensureAdminAccount(
                userRepository,
                passwordEncoder,
                backupEmail,
                backupPassword,
                "Tulivo Backup Admin"
            );
        };
    }

    private void ensureAdminAccount(
            AppUserRepository userRepository,
            PasswordEncoder passwordEncoder,
            String rawEmail,
            String rawPassword,
            String defaultName) {

        if (rawEmail == null || rawEmail.isBlank() || rawPassword == null || rawPassword.isBlank()) {
            return;
        }

        if (rawPassword.length() < 12) {
            throw new IllegalStateException(
                "Admin password must contain at least 12 characters."
            );
        }

        String email = rawEmail.trim().toLowerCase();

        AppUser user = userRepository.findByEmailIgnoreCase(email)
            .orElseGet(AppUser::new);

        if (user.getId() == null) {
            user.setFullName(defaultName);
            user.setEmail(email);
        }

        user.setRole(UserRole.ADMIN);
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        userRepository.save(user);
    }
}
