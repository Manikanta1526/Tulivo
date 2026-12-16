package com.tulivo.backend.config;

import java.sql.Connection;
import java.sql.Statement;

import javax.sql.DataSource;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class SchemaMigrationConfig {

    @Bean
    CommandLineRunner relaxOrderItemProductConstraint(DataSource dataSource) {
        return args -> {
            try (Connection connection = dataSource.getConnection();
                 Statement statement = connection.createStatement()) {
                statement.execute(
                    "ALTER TABLE order_items ALTER COLUMN product_id DROP NOT NULL"
                );
            } catch (Exception ignored) {
                // Table may not exist yet or column may already be nullable.
            }
        };
    }
}
