package com.passwordmanager.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.util.List;

public class AuthDto {

    @Data
    public static class RegisterRequest {
        @NotBlank(message = "Username is required")
        @Size(min = 3, max = 50, message = "Username must be between 3 and 50 characters")
        private String username;

        @Email(message = "Invalid email format")
        @NotBlank(message = "Email is required")
        private String email;

        @NotBlank(message = "Master password is required")
        @Size(min = 8, message = "Master password must be at least 8 characters")
        private String masterPassword;

        private String fullName;
        private String phoneNumber;
        private List<SecurityQuestionDto> securityQuestions;
    }

    @Data
    public static class LoginRequest {
        @NotBlank(message = "Username or email is required")
        private String usernameOrEmail;

        @NotBlank(message = "Password is required")
        private String masterPassword;
    }

    @Data
    public static class AuthResponse {
        private String token;
        private String username;
        private String email;
        private String fullName;
        private Boolean twoFactorEnabled;

        public AuthResponse(String token, String username, String email, String fullName, Boolean twoFactorEnabled) {
            this.token = token;
            this.username = username;
            this.email = email;
            this.fullName = fullName;
            this.twoFactorEnabled = twoFactorEnabled;
        }
    }

    @Data
    public static class SecurityQuestionDto {
        @NotBlank
        private String question;
        @NotBlank
        private String answer;
    }

    @Data
    public static class ChangePasswordRequest {
        @NotBlank
        private String currentPassword;
        @NotBlank
        @Size(min = 8)
        private String newPassword;
    }

    @Data
    public static class RecoverPasswordRequest {
        @NotBlank
        private String usernameOrEmail;
        private List<SecurityQuestionAnswerDto> answers;
        private String newPassword;
    }

    @Data
    public static class SecurityQuestionAnswerDto {
        private Long questionId;
        private String question;
        private String answer;
    }

    @Data
    public static class UpdateProfileRequest {
        private String fullName;
        private String email;
        private String phoneNumber;
    }

    @Data
    public static class VerifyMasterPasswordRequest {
        @NotBlank
        private String masterPassword;
    }

    @Data
    public static class TwoFactorRequest {
        private boolean enable;
        @NotBlank
        private String masterPassword;
    }
}
