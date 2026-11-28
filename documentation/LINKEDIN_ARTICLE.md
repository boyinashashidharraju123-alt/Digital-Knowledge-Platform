# LinkedIn Article Draft

## Building a Digital Knowledge Platform with Spring Boot Microservices

I developed a Digital Knowledge Platform & Content Access Management System using Java 17, Spring Boot and Spring Cloud.

### What the project solves
The platform provides a central place for digital learning resources while controlling who can manage and access content.

### Architecture
The application contains four services:
- Eureka Server for service discovery
- Auth Service for login and JWT generation
- API Gateway for routing and authentication
- Knowledge Service for content management

### Security
JWT-based authentication is used. Admin users can create, update and delete content, while students can view learning resources.

### Technologies
Java 17, Spring Boot, Spring Cloud Eureka, Spring Cloud Gateway, Spring Security, JWT, REST API, JPA and H2.

### Key learning outcomes
I learned how microservices communicate through service discovery, how an API gateway centralizes routing, and how JWT can be used with role-based access control.

### Suggested screenshots
1. Eureka dashboard with registered services.
2. Postman JWT login response.
3. Admin content creation.
4. Student read-only access.
5. API Gateway configuration.

#SpringBoot #Microservices #Java #JWT #APIGateway #Eureka #SoftwareDevelopment
