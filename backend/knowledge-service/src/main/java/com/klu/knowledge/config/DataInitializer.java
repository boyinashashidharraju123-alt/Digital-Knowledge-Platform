package com.klu.knowledge.config;

import com.klu.knowledge.entity.Content;
import com.klu.knowledge.repository.ContentRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class DataInitializer {

    @Bean
    CommandLineRunner seed(ContentRepository repo) {
        return args -> {
            if (repo.count() == 0) {
                repo.save(new Content(
                        "Java Microservices Architecture",
                        "Dr. James Gosling",
                        "BOOK",
                        "Comprehensive guide to Spring Boot, Eureka, API Gateway, and OpenFeign for building microservices.",
                        "O'Reilly Media",
                        2024,
                        "STUDENT",
                        false,
                        "Design service discovery with Eureka, route traffic via Spring Cloud Gateway, and build resilient OpenFeign inter-service clients.",
                        "Intermediate",
                        "3.5 Hours",
                        "Module 1: Service Registry & Discovery\nEureka allows microservices to register dynamically without hardcoding hostnames and ports.\n\nModule 2: API Gateway & Security\nCentralize CORS, routing predicates, and OAuth2 JWT verification at the gateway edge.\n\nModule 3: Inter-Service Communication\nUse declarative OpenFeign clients with load-balanced lb:// URIs for clean domain boundaries."
                ));
                repo.save(new Content(
                        "Cloud Computing Fundamentals",
                        "Dr. Priya Sharma",
                        "JOURNAL",
                        "VPC, subnets, IAM, storage and compute fundamentals for cloud practitioners.",
                        "IEEE Xplore",
                        2023,
                        "STUDENT",
                        false,
                        "Understand IaaS, PaaS, SaaS models, VPC networking, IAM least-privilege policies, and elastic compute scaling.",
                        "Beginner",
                        "2 Hours",
                        "Section 1: Cloud Service Models\nCompare Infrastructure, Platform, and Software as a Service across operational responsibility boundaries.\n\nSection 2: Virtual Networking & Security\nStructure public/private subnets, route tables, security groups, and role-based IAM identities."
                ));
                repo.save(new Content(
                        "Cybersecurity and Secure API Design",
                        "Dr. Bruce Schneier",
                        "RESEARCH",
                        "Authentication, authorization, JWT, and secure API design patterns.",
                        "ACM Digital Library",
                        2024,
                        "STUDENT",
                        true,
                        "Implement stateless HMAC-SHA256 JWT validation, BCrypt password hashing, RBAC enforcement, and zero-trust gateway policies.",
                        "Intermediate",
                        "2.5 Hours",
                        "Abstract & Key Findings\nModern distributed APIs require defense-in-depth: validate JWT signatures at both the gateway and downstream resource servers, enforce role claims via method security, and audit every access attempt."
                ));
                repo.save(new Content(
                        "Advanced Data Structures",
                        "Prof. Donald Knuth",
                        "BOOK",
                        "Trees, graphs, heaps, and advanced algorithmic techniques for senior developers.",
                        "Addison-Wesley",
                        2022,
                        "ADMIN",
                        true,
                        "Analyze balanced search trees, shortest-path graph algorithms, priority queues, and amortized complexity proofs.",
                        "Advanced",
                        "4 Hours",
                        "Chapter 1: Balanced Trees & Heaps\nExplore AVL rotations, Red-Black invariants, and Fibonacci heaps for priority scheduling.\n\nChapter 2: Graph Traversal & Flows\nApply Dijkstra, Bellman-Ford, and topological sorting in large-scale dependency graphs."
                ));
                repo.save(new Content(
                        "Digital Rights Management Systems",
                        "Dr. Ananya Krishnan",
                        "RESEARCH",
                        "Granular digital rights enforcement for online publishing platforms.",
                        "SpringerLink",
                        2025,
                        "ADMIN",
                        true,
                        "Architect subscription entitlements, expiry checks, audit trails, and policy-based content gating across microservices.",
                        "Advanced",
                        "3 Hours",
                        "Paper Summary\nGranular digital rights combine identity roles, time-bounded subscriptions (content-level and category-level), and immutable usage telemetry to safeguard academic publishing catalogs."
                ));
            } else {
                // Non-destructively enrich existing seeded rows that predate objectives/level/duration/contentBody
                repo.findAll().forEach(item -> {
                    boolean changed = false;
                    if (item.getObjectives() == null || item.getObjectives().isBlank()) {
                        item.setObjectives("Understand core principles, architectures, and applied concepts in " + item.getTitle() + ".");
                        changed = true;
                    }
                    if (item.getLevel() == null || item.getLevel().isBlank()) {
                        item.setLevel("ADMIN".equalsIgnoreCase(item.getAccessLevel()) ? "Advanced" : "Beginner");
                        changed = true;
                    }
                    if (item.getDuration() == null || item.getDuration().isBlank()) {
                        item.setDuration("2.5 Hours");
                        changed = true;
                    }
                    if (item.getContentBody() == null || item.getContentBody().isBlank()) {
                        item.setContentBody((item.getDescription() != null ? item.getDescription() : item.getTitle())
                                + "\n\nKey Study Notes:\n- Review objectives carefully before starting practice exercises.\n- Track your study duration via the built-in session timer.");
                        changed = true;
                    }
                    if (changed) repo.save(item);
                });
            }
        };
    }
}
