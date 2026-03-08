package com.passwordmanager.dto;

import com.passwordmanager.entity.PasswordEntry;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

import java.time.LocalDateTime;

public class PasswordEntryDto {

    @Data
    public static class CreateRequest {
        @NotBlank(message = "Account name is required")
        private String accountName;
        private String websiteUrl;
        private String usernameOrEmail;

        @NotBlank(message = "Password is required")
        private String password;

        private PasswordEntry.Category category = PasswordEntry.Category.OTHER;
        private String notes;
        private Boolean isFavorite = false;
    }

    @Data
    public static class UpdateRequest {
        private String accountName;
        private String websiteUrl;
        private String usernameOrEmail;
        private String password;
        private PasswordEntry.Category category;
        private String notes;
        private Boolean isFavorite;
    }

    @Data
    public static class Response {
        private Long id;
        private String accountName;
        private String websiteUrl;
        private String usernameOrEmail;
        private PasswordEntry.Category category;
        private String notes;
        private Boolean isFavorite;
        private String passwordStrength;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
        // password NOT included in regular response for security

        public static Response from(PasswordEntry entry) {
            Response r = new Response();
            r.id = entry.getId();
            r.accountName = entry.getAccountName();
            r.websiteUrl = entry.getWebsiteUrl();
            r.usernameOrEmail = entry.getUsernameOrEmail();
            r.category = entry.getCategory();
            r.notes = entry.getNotes();
            r.isFavorite = entry.getIsFavorite();
            r.passwordStrength = entry.getPasswordStrength();
            r.createdAt = entry.getCreatedAt();
            r.updatedAt = entry.getUpdatedAt();
            return r;
        }
    }

    @Data
    public static class DetailResponse {
        private Long id;
        private String accountName;
        private String websiteUrl;
        private String usernameOrEmail;
        private String password; // decrypted - only returned when master password is verified
        private PasswordEntry.Category category;
        private String notes;
        private Boolean isFavorite;
        private String passwordStrength;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;

        public static DetailResponse from(PasswordEntry entry, String decryptedPassword) {
            DetailResponse r = new DetailResponse();
            r.id = entry.getId();
            r.accountName = entry.getAccountName();
            r.websiteUrl = entry.getWebsiteUrl();
            r.usernameOrEmail = entry.getUsernameOrEmail();
            r.password = decryptedPassword;
            r.category = entry.getCategory();
            r.notes = entry.getNotes();
            r.isFavorite = entry.getIsFavorite();
            r.passwordStrength = entry.getPasswordStrength();
            r.createdAt = entry.getCreatedAt();
            r.updatedAt = entry.getUpdatedAt();
            return r;
        }
    }

    @Data
    public static class DashboardStats {
        private long totalPasswords;
        private long weakPasswords;
        private long favoritePasswords;
        private java.util.List<Response> recentPasswords;
    }

    @Data
    public static class SecurityAuditReport {
        private java.util.List<Response> weakPasswords;
        private java.util.List<Response> reusedPasswords;
        private java.util.List<Response> oldPasswords;
        private long totalVulnerable;
    }
}
