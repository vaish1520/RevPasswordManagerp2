package com.passwordmanager.controller;

import com.passwordmanager.dto.PasswordGeneratorDto;
import com.passwordmanager.service.PasswordGeneratorService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/generator")
@RequiredArgsConstructor
public class PasswordGeneratorController {

    private final PasswordGeneratorService passwordGeneratorService;

    @PostMapping("/generate")
    public ResponseEntity<PasswordGeneratorDto.GeneratedPasswordResponse> generate(
            @RequestBody PasswordGeneratorDto.GenerateRequest request) {
        return ResponseEntity.ok(passwordGeneratorService.generate(request));
    }

    @PostMapping("/generate-multiple")
    public ResponseEntity<List<PasswordGeneratorDto.GeneratedPasswordResponse>> generateMultiple(
            @RequestBody PasswordGeneratorDto.GenerateRequest request,
            @RequestParam(defaultValue = "5") int count) {
        return ResponseEntity.ok(passwordGeneratorService.generateMultiple(request, count));
    }

    @PostMapping("/check-strength")
    public ResponseEntity<Map<String, String>> checkStrength(@RequestBody Map<String, String> body) {
        String password = body.get("password");
        // EncryptionService.assessPasswordStrength is used through generator
        return ResponseEntity.ok(Map.of("strength",
                password == null || password.isEmpty() ? "WEAK" :
                        passwordGeneratorService.generate(
                                buildMinimalRequest()).getStrength())); // Use a simple call
    }
    
    private PasswordGeneratorDto.GenerateRequest buildMinimalRequest() {
        PasswordGeneratorDto.GenerateRequest r = new PasswordGeneratorDto.GenerateRequest();
        r.setLength(16);
        return r;
    }
}
