package com.klu.auth.config;

import com.klu.auth.entity.User;
import com.klu.auth.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

/**
 * Seeds two demo users on startup if the table is empty.
 * Admin: admin / admin123
 * Student: student / student123
 */
@Configuration
public class DataInitializer {

    @Bean
    CommandLineRunner seedUsers(UserRepository userRepository, PasswordEncoder encoder) {
        return args -> {
            if (userRepository.findByUsernameIgnoreCase("2400030003").isEmpty()) {
                userRepository.save(new User("2400030003", "admin2400030003@scholarsphere.com",
                        encoder.encode("Hasini@1623"), "ADMIN"));
            }
            if (userRepository.findByUsernameIgnoreCase("100").isEmpty()) {
                userRepository.save(new User("100", "student100@scholarsphere.com",
                        encoder.encode("Shasi@1623"), "STUDENT"));
            }
            if (userRepository.count() == 0) {
                userRepository.save(new User("admin", "admin@scholarsphere.com",
                        encoder.encode("admin123"), "ADMIN"));
                userRepository.save(new User("student", "student@scholarsphere.com",
                        encoder.encode("student123"), "STUDENT"));
                userRepository.save(new User("researcher", "researcher@scholarsphere.com",
                        encoder.encode("research123"), "STUDENT"));
                System.out.println("[Auth-Service] Demo users seeded: admin/admin123, student/student123, researcher/research123");
            }
        };
    }
}
