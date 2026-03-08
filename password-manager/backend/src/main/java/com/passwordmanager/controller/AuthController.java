package com.passwordmanager.controller;

import com.passwordmanager.dto.AuthDto;
import com.passwordmanager.entity.SecurityQuestion;
import com.passwordmanager.entity.User;
import com.passwordmanager.entity.VerificationCode;
import com.passwordmanager.repository.UserRepository;
import com.passwordmanager.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final UserRepository userRepository;

    @GetMapping("/health")
    public ResponseEntity<Map<String, String>> health() {
        return ResponseEntity.ok(Map.of("status", "UP", "service", "Password Manager API"));
    }

    @PostMapping("/auth/register")
    public ResponseEntity<AuthDto.AuthResponse> register(@Valid @RequestBody AuthDto.RegisterRequest request) {
        return ResponseEntity.ok(authService.register(request));
    }

    @PostMapping("/auth/login")
    public ResponseEntity<AuthDto.AuthResponse> login(@Valid @RequestBody AuthDto.LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @PostMapping("/auth/recover-password/questions")
    public ResponseEntity<List<Map<String, Object>>> getSecurityQuestions(
            @RequestBody Map<String, String> body) {
        List<SecurityQuestion> questions = authService.getSecurityQuestions(body.get("usernameOrEmail"));
        List<Map<String, Object>> result = questions.stream()
                .map(q -> Map.of("id", (Object) q.getId(), "question", q.getQuestion()))
                .collect(Collectors.toList());
        return ResponseEntity.ok(result);
    }

    @PostMapping("/auth/recover-password")
    public ResponseEntity<Map<String, String>> recoverPassword(
            @RequestBody AuthDto.RecoverPasswordRequest request) {
        authService.recoverPassword(request);
        return ResponseEntity.ok(Map.of("message", "Password recovered successfully"));
    }

    @GetMapping("/users/profile")
    public ResponseEntity<Map<String, Object>> getProfile(@AuthenticationPrincipal UserDetails userDetails) {
        User user = authService.getUserByUsername(userDetails.getUsername());
        return ResponseEntity.ok(Map.of(
                "id", user.getId(),
                "username", user.getUsername(),
                "email", user.getEmail(),
                "fullName", user.getFullName() != null ? user.getFullName() : "",
                "phoneNumber", user.getPhoneNumber() != null ? user.getPhoneNumber() : "",
                "twoFactorEnabled", user.getTwoFactorEnabled(),
                "createdAt", user.getCreatedAt()
        ));
    }

    @PutMapping("/users/profile")
    public ResponseEntity<Map<String, String>> updateProfile(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestBody AuthDto.UpdateProfileRequest request) {
        authService.updateProfile(userDetails.getUsername(), request);
        return ResponseEntity.ok(Map.of("message", "Profile updated successfully"));
    }

    @PostMapping("/users/change-password")
    public ResponseEntity<Map<String, String>> changePassword(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody AuthDto.ChangePasswordRequest request) {
        authService.changePassword(userDetails.getUsername(), request);
        return ResponseEntity.ok(Map.of("message", "Password changed successfully"));
    }

    @PostMapping("/users/verify-master-password")
    public ResponseEntity<Map<String, Boolean>> verifyMasterPassword(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestBody AuthDto.VerifyMasterPasswordRequest request) {
        boolean valid = authService.verifyMasterPassword(userDetails.getUsername(), request.getMasterPassword());
        return ResponseEntity.ok(Map.of("valid", valid));
    }

    @PostMapping("/users/send-verification-code")
    public ResponseEntity<Map<String, String>> sendVerificationCode(
            @AuthenticationPrincipal UserDetails userDetails) {
        User user = authService.getUserByUsername(userDetails.getUsername());
        String code = authService.generateVerificationCode(user.getId(), VerificationCode.CodeType.SENSITIVE_OPERATION);
        // In production, this would be emailed. For demo, return it.
        return ResponseEntity.ok(Map.of("message", "Verification code sent", "code", code));
    }

    @PostMapping("/users/validate-verification-code")
    public ResponseEntity<Map<String, Boolean>> validateVerificationCode(
            @RequestBody Map<String, String> body) {
        boolean valid = authService.validateVerificationCode(
                body.get("code"), VerificationCode.CodeType.SENSITIVE_OPERATION);
        return ResponseEntity.ok(Map.of("valid", valid));
    }

    @PutMapping("/users/two-factor")
    public ResponseEntity<Map<String, String>> toggleTwoFactor(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestBody AuthDto.TwoFactorRequest request) {
        if (!authService.verifyMasterPassword(userDetails.getUsername(), request.getMasterPassword())) {
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid master password"));
        }
        authService.toggleTwoFactor(userDetails.getUsername(), request.isEnable());
        return ResponseEntity.ok(Map.of("message", "Two-factor authentication " + (request.isEnable() ? "enabled" : "disabled")));
    }

    @GetMapping("/users/security-questions")
    public ResponseEntity<List<Map<String, Object>>> getUserSecurityQuestions(
            @AuthenticationPrincipal UserDetails userDetails) {
        User user = authService.getUserByUsername(userDetails.getUsername());
        List<SecurityQuestion> questions = authService.getSecurityQuestions(user.getUsername());
        List<Map<String, Object>> result = questions.stream()
                .map(q -> Map.of("id", (Object) q.getId(), "question", q.getQuestion()))
                .collect(Collectors.toList());
        return ResponseEntity.ok(result);
    }

    @PostMapping("/auth/recover/send-otp")
    public ResponseEntity<Map<String, String>> sendRecoveryOtp(
            @RequestBody Map<String, String> body) {
        String usernameOrEmail = body.get("usernameOrEmail");
        User user = authService.getUserByUsername(
                userRepository.findByUsernameOrEmail(usernameOrEmail, usernameOrEmail)
                        .orElseThrow(() -> new RuntimeException("User not found"))
                        .getUsername()
        );
        String code = authService.generateVerificationCode(user.getId(), VerificationCode.CodeType.PASSWORD_RESET);
        // OTP is logged to console as per requirements
        System.out.println("=================================================");
        System.out.println("  PASSWORD RECOVERY OTP for [" + usernameOrEmail + "]: " + code);
        System.out.println("  This code expires in 10 minutes.");
        System.out.println("=================================================");
        return ResponseEntity.ok(Map.of("message", "OTP sent. Check application console."));
    }

    @PostMapping("/auth/recover/validate-otp")
    public ResponseEntity<Map<String, Boolean>> validateRecoveryOtp(
            @RequestBody Map<String, String> body) {
        String code = body.get("code");
        // Validate without consuming — consuming happens at reset step
        boolean valid = authService.peekVerificationCode(code, VerificationCode.CodeType.PASSWORD_RESET);
        return ResponseEntity.ok(Map.of("valid", valid));
    }

    @PostMapping("/auth/recover/reset-via-otp")
    public ResponseEntity<Map<String, String>> resetPasswordViaOtp(
            @RequestBody Map<String, String> body) {
        String usernameOrEmail = body.get("usernameOrEmail");
        String code = body.get("code");
        String newPassword = body.get("newPassword");
        authService.recoverPasswordViaOtp(usernameOrEmail, code, newPassword);
        return ResponseEntity.ok(Map.of("message", "Password reset successfully"));
    }
}
