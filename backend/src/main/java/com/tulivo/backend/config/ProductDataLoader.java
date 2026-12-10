
package com.tulivo.backend.config;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import com.tulivo.backend.model.Product;
import com.tulivo.backend.repository.ProductRepository;

@Configuration
public class ProductDataLoader {

    @Bean
    CommandLineRunner loadProducts(ProductRepository repository) {
        return args -> {
            if (repository.count() > 0) {
                return;
            }

            Product bangles = createProduct(
                "Classic Silk Thread Bangles",
                "Handcrafted silk thread bangles for everyday elegance.",
                "Silk Thread Bangles",
                "299.00",
                "https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=700&q=85",
                "Red, Green, Pink, Blue",
                30,
                "BESTSELLER"
            );

            Product earrings = createProduct(
                "Traditional Gold-Tone Earrings",
                "Traditional earrings for festive occasions.",
                "Earrings",
                "249.00",
                "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=700&q=85",
                "Gold",
                20,
                "POPULAR"
            );

            Product bridal = createProduct(
                "Elegant Bridal Bangle Set",
                "A beautiful bangle set for bridal celebrations.",
                "Silk Thread Bangles",
                "899.00",
                "https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=700&q=85",
                "Red, Maroon, Green",
                10,
                "BRIDAL"
            );

            Product pins = createProduct(
                "Traditional Saree Pins",
                "Decorative accessories for traditional outfits.",
                "Saree Pins",
                "199.00",
                "https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=700&q=85",
                "Gold, Silver",
                25,
                "NEW"
            );

            repository.saveAll(
                List.of(bangles, earrings, bridal, pins)
            );

            System.out.println("Tulivo sample products inserted.");
        };
    }

    private Product createProduct(
        String name,
        String description,
        String category,
        String price,
        String imageUrl,
        String availableColors,
        int stockQuantity,
        String label
    ) {
        Product product = new Product();

        product.setName(name);
        product.setDescription(description);
        product.setCategory(category);
        product.setPrice(new BigDecimal(price));
        product.setImageUrl(imageUrl);
        product.setAvailableColors(availableColors);
        product.setStockQuantity(stockQuantity);
        product.setLabel(label);

        return product;
    }
}
