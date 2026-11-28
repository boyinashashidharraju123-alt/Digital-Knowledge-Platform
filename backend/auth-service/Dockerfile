# Build stage
FROM maven:3.9.9-eclipse-temurin-17 AS build
WORKDIR /app
COPY pom.xml ./
COPY eureka-server/pom.xml eureka-server/
COPY auth-service/pom.xml auth-service/
COPY knowledge-service/pom.xml knowledge-service/
COPY access-service/pom.xml access-service/
COPY usage-service/pom.xml usage-service/
COPY api-gateway/pom.xml api-gateway/
COPY auth-service/src auth-service/src
RUN mvn -B clean package -pl auth-service -am -DskipTests

# Run stage
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
COPY --from=build /app/auth-service/target/*.jar app.jar
EXPOSE 8081
ENTRYPOINT ["java", "-jar", "app.jar"]
