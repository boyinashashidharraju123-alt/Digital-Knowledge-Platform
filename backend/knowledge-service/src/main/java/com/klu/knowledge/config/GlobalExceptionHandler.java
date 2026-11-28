package com.klu.knowledge.config;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.LinkedHashMap;
import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> handleValidation(MethodArgumentNotValidException ex) {
        Map<String, String> details = new LinkedHashMap<>();
        ex.getBindingResult().getFieldErrors()
                .forEach(err -> details.put(err.getField(),
                        err.getDefaultMessage() != null ? err.getDefaultMessage() : "Invalid value"));
        String firstMessage = details.values().stream().findFirst().orElse("Validation failed");
        return ResponseEntity.badRequest().body(Map.of(
                "error", firstMessage,
                "details", details
        ));
    }
}
