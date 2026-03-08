package com.passwordmanager.service;

import com.passwordmanager.dto.AuthDto;
import com.passwordmanager.dto.PasswordEntryDto;
import com.passwordmanager.entity.PasswordEntry;
import com.passwordmanager.entity.User;
import com.passwordmanager.repository.PasswordEntryRepository;
import com.passwordmanager.repository.SecurityQuestionRepository;
import com.passwordmanager.repository.UserRepository;
import com.passwordmanager.repository.VerificationCodeRepository;
import com.passwordmanager.security.JwtUtil;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PasswordManagerServiceTest {

    @Mock private UserRepository userRepository;
    @Mock private SecurityQuestionRepository securityQuestionRepository;
    @Mock private VerificationCodeRepository verificationCodeRepository;
    @Mock private PasswordEncoder passwordEncoder;
    @Mock private JwtUtil jwtUtil;
    @Mock private AuthenticationManager authenticationManager;
    @Mock private UserDetailsService userDetailsService;
    @Mock private PasswordEntryRepository passwordEntryRepository;

    @InjectMocks
    private AuthService authService;

    private EncryptionService encryptionService;
    private PasswordEntryService passwordEntryService;

    @BeforeEach
    void setUp() {
        encryptionService = new EncryptionService();
        org.springframework.test.util.ReflectionTestUtils.setField(encryptionService, "encryptionKey", "MySecretKey12345MySecretKey12345");
        passwordEntryService = new PasswordEntryService(passwordEntryRepository, encryptionService);
    }

    // ==================== EncryptionService Tests ====================

    @Test
    void testPasswordEncryptionAndDecryption() {
        String original = "MySecurePassword123!";
        String encrypted = encryptionService.encrypt(original);
        String decrypted = encryptionService.decrypt(encrypted);

        assertNotEquals(original, encrypted, "Encrypted password should differ from original");
        assertEquals(original, decrypted, "Decrypted password should match original");
    }

    @Test
    void testPasswordStrength_Weak() {
        assertEquals("WEAK", encryptionService.assessPasswordStrength("abc"));
    }

    @Test
    void testPasswordStrength_Medium() {
        assertEquals("MEDIUM", encryptionService.assessPasswordStrength("Abc12345"));
    }

    @Test
    void testPasswordStrength_Strong() {
        assertEquals("STRONG", encryptionService.assessPasswordStrength("Abc12345!Xyz"));
    }

    @Test
    void testPasswordStrength_VeryStrong() {
        assertEquals("VERY_STRONG", encryptionService.assessPasswordStrength("Abc12345!Xyz#Very$Strong99"));
    }

    @Test
    void testPasswordStrength_Null() {
        assertEquals("WEAK", encryptionService.assessPasswordStrength(null));
    }

    // ==================== AuthService Tests ====================

    @Test
    void testRegister_UsernameAlreadyExists() {
        when(userRepository.existsByUsername("testuser")).thenReturn(true);

        AuthDto.RegisterRequest req = new AuthDto.RegisterRequest();
        req.setUsername("testuser");
        req.setEmail("test@test.com");
        req.setMasterPassword("SecurePass123!");

        assertThrows(RuntimeException.class, () -> authService.register(req));
    }

    @Test
    void testRegister_EmailAlreadyExists() {
        when(userRepository.existsByUsername("testuser")).thenReturn(false);
        when(userRepository.existsByEmail("test@test.com")).thenReturn(true);

        AuthDto.RegisterRequest req = new AuthDto.RegisterRequest();
        req.setUsername("testuser");
        req.setEmail("test@test.com");
        req.setMasterPassword("SecurePass123!");

        assertThrows(RuntimeException.class, () -> authService.register(req));
    }

    @Test
    void testRegister_InsufficientSecurityQuestions() {
        when(userRepository.existsByUsername(anyString())).thenReturn(false);
        when(userRepository.existsByEmail(anyString())).thenReturn(false);

        AuthDto.RegisterRequest req = new AuthDto.RegisterRequest();
        req.setUsername("testuser");
        req.setEmail("test@test.com");
        req.setMasterPassword("SecurePass123!");
        req.setSecurityQuestions(java.util.Collections.emptyList());

        assertThrows(RuntimeException.class, () -> authService.register(req));
    }

    @Test
    void testVerifyMasterPassword_Valid() {
        User user = User.builder()
                .username("testuser")
                .masterPassword("$2a$10$encodedHash")
                .build();
        when(userRepository.findByUsername("testuser")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("correctPassword", "$2a$10$encodedHash")).thenReturn(true);

        assertTrue(authService.verifyMasterPassword("testuser", "correctPassword"));
    }

    @Test
    void testVerifyMasterPassword_Invalid() {
        User user = User.builder()
                .username("testuser")
                .masterPassword("$2a$10$encodedHash")
                .build();
        when(userRepository.findByUsername("testuser")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrongPassword", "$2a$10$encodedHash")).thenReturn(false);

        assertFalse(authService.verifyMasterPassword("testuser", "wrongPassword"));
    }

    // ==================== PasswordEntryService Tests ====================

    @Test
    void testCreatePasswordEntry() {
        User user = User.builder().id(1L).username("testuser").build();
        PasswordEntryDto.CreateRequest req = new PasswordEntryDto.CreateRequest();
        req.setAccountName("Facebook");
        req.setPassword("MyFBPass123!");
        req.setCategory(PasswordEntry.Category.SOCIAL_MEDIA);

        PasswordEntry savedEntry = PasswordEntry.builder()
                .id(1L)
                .user(user)
                .accountName("Facebook")
                .encryptedPassword(encryptionService.encrypt("MyFBPass123!"))
                .category(PasswordEntry.Category.SOCIAL_MEDIA)
                .isFavorite(false)
                .passwordStrength("STRONG")
                .build();

        when(passwordEntryRepository.save(any(PasswordEntry.class))).thenReturn(savedEntry);

        PasswordEntryDto.Response response = passwordEntryService.create(user, req);

        assertNotNull(response);
        assertEquals("Facebook", response.getAccountName());
        assertEquals(PasswordEntry.Category.SOCIAL_MEDIA, response.getCategory());
    }

    @Test
    void testGetDashboardStats() {
        when(passwordEntryRepository.countByUserId(1L)).thenReturn(10L);
        when(passwordEntryRepository.countWeakPasswordsByUserId(1L)).thenReturn(2L);
        when(passwordEntryRepository.findByUserIdAndIsFavoriteTrue(1L)).thenReturn(java.util.Collections.emptyList());
        when(passwordEntryRepository.findRecentByUserId(1L)).thenReturn(java.util.Collections.emptyList());

        PasswordEntryDto.DashboardStats stats = passwordEntryService.getDashboardStats(1L);

        assertEquals(10L, stats.getTotalPasswords());
        assertEquals(2L, stats.getWeakPasswords());
    }

    // ==================== PasswordGeneratorService Tests ====================

    @Test
    void testPasswordGeneratorService() {
        PasswordGeneratorService generatorService = new PasswordGeneratorService(encryptionService);
        com.passwordmanager.dto.PasswordGeneratorDto.GenerateRequest req =
                new com.passwordmanager.dto.PasswordGeneratorDto.GenerateRequest();
        req.setLength(16);
        req.setIncludeUppercase(true);
        req.setIncludeLowercase(true);
        req.setIncludeNumbers(true);
        req.setIncludeSpecial(true);

        var result = generatorService.generate(req);

        assertNotNull(result.getPassword());
        assertEquals(16, result.getPassword().length());
        assertNotNull(result.getStrength());
    }

    @Test
    void testPasswordGeneratorInvalidLength() {
        PasswordGeneratorService generatorService = new PasswordGeneratorService(encryptionService);
        com.passwordmanager.dto.PasswordGeneratorDto.GenerateRequest req =
                new com.passwordmanager.dto.PasswordGeneratorDto.GenerateRequest();
        req.setLength(4); // Invalid - less than 8

        assertThrows(IllegalArgumentException.class, () -> generatorService.generate(req));
    }

    @Test
    void testGenerateMultiplePasswords() {
        PasswordGeneratorService generatorService = new PasswordGeneratorService(encryptionService);
        com.passwordmanager.dto.PasswordGeneratorDto.GenerateRequest req =
                new com.passwordmanager.dto.PasswordGeneratorDto.GenerateRequest();
        req.setLength(12);

        var results = generatorService.generateMultiple(req, 5);

        assertEquals(5, results.size());
        results.forEach(r -> {
            assertNotNull(r.getPassword());
            assertEquals(12, r.getPassword().length());
        });
    }
}
