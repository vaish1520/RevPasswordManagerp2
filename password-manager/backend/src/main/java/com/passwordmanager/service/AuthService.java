package com.passwordmanager.service;

import com.passwordmanager.dto.AuthDto;
import com.passwordmanager.entity.SecurityQuestion;
import com.passwordmanager.entity.User;
import com.passwordmanager.entity.VerificationCode;
import com.passwordmanager.repository.SecurityQuestionRepository;
import com.passwordmanager.repository.UserRepository;
import com.passwordmanager.repository.VerificationCodeRepository;
import com.passwordmanager.security.JwtUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuthService {

    private final UserRepository userRepository;
    private final SecurityQuestionRepository securityQuestionRepository;
    private final VerificationCodeRepository verificationCodeRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final AuthenticationManager authenticationManager;
    private final UserDetailsService userDetailsService;

    @Transactional
    public AuthDto.AuthResponse register(AuthDto.RegisterRequest request) {
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new RuntimeException("Username already taken");
        }
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new RuntimeException("Email already registered");
        }
        if (request.getSecurityQuestions() == null || request.getSecurityQuestions().size() < 3) {
            throw new RuntimeException("At least 3 security questions are required");
        }

        User user = User.builder()
                .username(request.getUsername())
                .email(request.getEmail())
                .masterPassword(passwordEncoder.encode(request.getMasterPassword()))
                .fullName(request.getFullName())
                .phoneNumber(request.getPhoneNumber())
                .build();
        user = userRepository.save(user);

        final Long userId = user.getId();
        List<SecurityQuestion> questions = request.getSecurityQuestions().stream()
                .map(q -> SecurityQuestion.builder()
                        .user(userRepository.getReferenceById(userId))
                        .question(q.getQuestion())
                        .answerHash(passwordEncoder.encode(q.getAnswer().toLowerCase().trim()))
                        .build())
                .collect(Collectors.toList());
        securityQuestionRepository.saveAll(questions);

        UserDetails userDetails = userDetailsService.loadUserByUsername(user.getUsername());
        String token = jwtUtil.generateToken(userDetails);

        return new AuthDto.AuthResponse(token, user.getUsername(), user.getEmail(),
                user.getFullName(), user.getTwoFactorEnabled());
    }

    public AuthDto.AuthResponse login(AuthDto.LoginRequest request) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.getUsernameOrEmail(),
                        request.getMasterPassword()
                )
        );

        User user = userRepository.findByUsernameOrEmail(request.getUsernameOrEmail(), request.getUsernameOrEmail())
                .orElseThrow(() -> new RuntimeException("User not found"));

        UserDetails userDetails = userDetailsService.loadUserByUsername(user.getUsername());
        String token = jwtUtil.generateToken(userDetails);

        return new AuthDto.AuthResponse(token, user.getUsername(), user.getEmail(),
                user.getFullName(), user.getTwoFactorEnabled());
    }

    public User getUserByUsername(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));
    }

    @Transactional
    public void changePassword(String username, AuthDto.ChangePasswordRequest request) {
        User user = getUserByUsername(username);
        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getMasterPassword())) {
            throw new BadCredentialsException("Current password is incorrect");
        }
        user.setMasterPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
    }

    @Transactional
    public void updateProfile(String username, AuthDto.UpdateProfileRequest request) {
        User user = getUserByUsername(username);
        if (request.getFullName() != null) user.setFullName(request.getFullName());
        if (request.getPhoneNumber() != null) user.setPhoneNumber(request.getPhoneNumber());
        if (request.getEmail() != null && !request.getEmail().equals(user.getEmail())) {
            if (userRepository.existsByEmail(request.getEmail())) {
                throw new RuntimeException("Email already in use");
            }
            user.setEmail(request.getEmail());
        }
        userRepository.save(user);
    }

    public boolean verifyMasterPassword(String username, String password) {
        User user = getUserByUsername(username);
        return passwordEncoder.matches(password, user.getMasterPassword());
    }

    public List<SecurityQuestion> getSecurityQuestions(String usernameOrEmail) {
        User user = userRepository.findByUsernameOrEmail(usernameOrEmail, usernameOrEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));
        return securityQuestionRepository.findByUserId(user.getId());
    }

    @Transactional
    public void recoverPassword(AuthDto.RecoverPasswordRequest request) {
        User user = userRepository.findByUsernameOrEmail(request.getUsernameOrEmail(), request.getUsernameOrEmail())
                .orElseThrow(() -> new RuntimeException("User not found"));

        List<SecurityQuestion> questions = securityQuestionRepository.findByUserId(user.getId());

        long correctAnswers = request.getAnswers().stream()
                .filter(a -> {
                    return questions.stream()
                            .filter(q -> q.getId().equals(a.getQuestionId()))
                            .anyMatch(q -> passwordEncoder.matches(
                                    a.getAnswer().toLowerCase().trim(), q.getAnswerHash()));
                })
                .count();

        if (correctAnswers < 3) {
            throw new BadCredentialsException("Security question answers are incorrect");
        }

        user.setMasterPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
    }

    @Transactional
    public String generateVerificationCode(Long userId, VerificationCode.CodeType type) {
        verificationCodeRepository.invalidateAllCodesForUser(userId, type);

        String code = String.format("%06d", new SecureRandom().nextInt(1000000));
        VerificationCode vc = VerificationCode.builder()
                .userId(userId)
                .code(code)
                .type(type)
                .expiresAt(LocalDateTime.now().plusMinutes(10))
                .build();
        verificationCodeRepository.save(vc);

        log.info("Generated verification code for user {}: {} (simulated - would be emailed)", userId, code);
        return code;
    }

    public boolean validateVerificationCode(String code, VerificationCode.CodeType type) {
        return verificationCodeRepository.findByCodeAndTypeAndIsUsedFalse(code, type)
                .map(vc -> {
                    if (vc.isValid()) {
                        vc.setIsUsed(true);
                        verificationCodeRepository.save(vc);
                        return true;
                    }
                    return false;
                })
                .orElse(false);
    }

    // Validates without consuming — used for OTP preview before password reset
    public boolean peekVerificationCode(String code, VerificationCode.CodeType type) {
        return verificationCodeRepository.findByCodeAndTypeAndIsUsedFalse(code, type)
                .map(vc -> vc.isValid())
                .orElse(false);
    }

    @Transactional
    public void recoverPasswordViaOtp(String usernameOrEmail, String code, String newPassword) {
        User user = userRepository.findByUsernameOrEmail(usernameOrEmail, usernameOrEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));
        // Validate and consume the OTP
        boolean valid = validateVerificationCode(code, VerificationCode.CodeType.PASSWORD_RESET);
        if (!valid) {
            throw new RuntimeException("Invalid or expired OTP code");
        }
        user.setMasterPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);
    }

    @Transactional
    public void toggleTwoFactor(String username, boolean enable) {
        User user = getUserByUsername(username);
        user.setTwoFactorEnabled(enable);
        if (!enable) user.setTwoFactorSecret(null);
        userRepository.save(user);
    }
}
