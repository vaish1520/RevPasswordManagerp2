package com.passwordmanager.service;

import com.passwordmanager.dto.PasswordGeneratorDto;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

@Service
@RequiredArgsConstructor
public class PasswordGeneratorService {

    private static final String UPPERCASE = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    private static final String LOWERCASE = "abcdefghijklmnopqrstuvwxyz";
    private static final String NUMBERS = "0123456789";
    private static final String SPECIAL = "!@#$%^&*()_+-=[]{}|;:,.<>?";
    private static final String SIMILAR = "0O1lI";

    private final EncryptionService encryptionService;
    private final SecureRandom random = new SecureRandom();

    public PasswordGeneratorDto.GeneratedPasswordResponse generate(PasswordGeneratorDto.GenerateRequest request) {
        if (request.getLength() < 8 || request.getLength() > 64) {
            throw new IllegalArgumentException("Password length must be between 8 and 64");
        }

        StringBuilder charset = new StringBuilder();
        List<Character> requiredChars = new ArrayList<>();

        if (request.isIncludeUppercase()) {
            String chars = request.isExcludeSimilar() ?
                    removeChars(UPPERCASE, SIMILAR) : UPPERCASE;
            charset.append(chars);
            if (!chars.isEmpty()) requiredChars.add(chars.charAt(random.nextInt(chars.length())));
        }
        if (request.isIncludeLowercase()) {
            String chars = request.isExcludeSimilar() ?
                    removeChars(LOWERCASE, SIMILAR) : LOWERCASE;
            charset.append(chars);
            if (!chars.isEmpty()) requiredChars.add(chars.charAt(random.nextInt(chars.length())));
        }
        if (request.isIncludeNumbers()) {
            String chars = request.isExcludeSimilar() ?
                    removeChars(NUMBERS, SIMILAR) : NUMBERS;
            charset.append(chars);
            if (!chars.isEmpty()) requiredChars.add(chars.charAt(random.nextInt(chars.length())));
        }
        if (request.isIncludeSpecial()) {
            charset.append(SPECIAL);
            requiredChars.add(SPECIAL.charAt(random.nextInt(SPECIAL.length())));
        }

        if (charset.isEmpty()) {
            charset.append(LOWERCASE);
        }

        List<Character> passwordChars = new ArrayList<>(requiredChars);
        for (int i = passwordChars.size(); i < request.getLength(); i++) {
            passwordChars.add(charset.charAt(random.nextInt(charset.length())));
        }
        Collections.shuffle(passwordChars, random);

        String password = passwordChars.stream()
                .collect(StringBuilder::new, StringBuilder::append, StringBuilder::append)
                .toString();

        PasswordGeneratorDto.GeneratedPasswordResponse response = new PasswordGeneratorDto.GeneratedPasswordResponse();
        response.setPassword(password);
        response.setStrength(encryptionService.assessPasswordStrength(password));
        return response;
    }

    public List<PasswordGeneratorDto.GeneratedPasswordResponse> generateMultiple(
            PasswordGeneratorDto.GenerateRequest request, int count) {
        List<PasswordGeneratorDto.GeneratedPasswordResponse> results = new ArrayList<>();
        for (int i = 0; i < Math.min(count, 10); i++) {
            results.add(generate(request));
        }
        return results;
    }

    private String removeChars(String source, String charsToRemove) {
        StringBuilder result = new StringBuilder();
        for (char c : source.toCharArray()) {
            if (charsToRemove.indexOf(c) == -1) {
                result.append(c);
            }
        }
        return result.toString();
    }
}
