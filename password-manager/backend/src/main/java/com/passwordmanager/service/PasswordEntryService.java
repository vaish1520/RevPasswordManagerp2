package com.passwordmanager.service;

import com.passwordmanager.dto.PasswordEntryDto;
import com.passwordmanager.entity.PasswordEntry;
import com.passwordmanager.entity.User;
import com.passwordmanager.repository.PasswordEntryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PasswordEntryService {

    private final PasswordEntryRepository passwordEntryRepository;
    private final EncryptionService encryptionService;

    @Transactional
    public PasswordEntryDto.Response create(User user, PasswordEntryDto.CreateRequest request) {
        String strength = encryptionService.assessPasswordStrength(request.getPassword());
        String encrypted = encryptionService.encrypt(request.getPassword());

        PasswordEntry entry = PasswordEntry.builder()
                .user(user)
                .accountName(request.getAccountName())
                .websiteUrl(request.getWebsiteUrl())
                .usernameOrEmail(request.getUsernameOrEmail())
                .encryptedPassword(encrypted)
                .category(request.getCategory())
                .notes(request.getNotes())
                .isFavorite(request.getIsFavorite())
                .passwordStrength(strength)
                .build();

        return PasswordEntryDto.Response.from(passwordEntryRepository.save(entry));
    }

    public List<PasswordEntryDto.Response> getAll(Long userId, String search,
                                                    String category, String sortBy) {
        List<PasswordEntry> entries;

        if (search != null && !search.isEmpty()) {
            entries = passwordEntryRepository.searchByUserIdAndKeyword(userId, search);
        } else if (category != null && !category.isEmpty()) {
            try {
                entries = passwordEntryRepository.findByUserIdAndCategory(
                        userId, PasswordEntry.Category.valueOf(category));
            } catch (IllegalArgumentException e) {
                entries = passwordEntryRepository.findByUserId(userId);
            }
        } else {
            entries = passwordEntryRepository.findByUserId(userId);
        }

        if ("name".equals(sortBy)) {
            entries.sort(Comparator.comparing(PasswordEntry::getAccountName));
        } else if ("modified".equals(sortBy)) {
            entries.sort(Comparator.comparing(PasswordEntry::getUpdatedAt).reversed());
        } else {
            entries.sort(Comparator.comparing(PasswordEntry::getCreatedAt).reversed());
        }

        return entries.stream().map(PasswordEntryDto.Response::from).collect(Collectors.toList());
    }

    public PasswordEntryDto.DetailResponse getDetail(Long userId, Long entryId) {
        PasswordEntry entry = passwordEntryRepository.findByIdAndUserId(entryId, userId)
                .orElseThrow(() -> new RuntimeException("Password entry not found"));
        String decrypted = encryptionService.decrypt(entry.getEncryptedPassword());
        return PasswordEntryDto.DetailResponse.from(entry, decrypted);
    }

    @Transactional
    public PasswordEntryDto.Response update(Long userId, Long entryId, PasswordEntryDto.UpdateRequest request) {
        PasswordEntry entry = passwordEntryRepository.findByIdAndUserId(entryId, userId)
                .orElseThrow(() -> new RuntimeException("Password entry not found"));

        if (request.getAccountName() != null) entry.setAccountName(request.getAccountName());
        if (request.getWebsiteUrl() != null) entry.setWebsiteUrl(request.getWebsiteUrl());
        if (request.getUsernameOrEmail() != null) entry.setUsernameOrEmail(request.getUsernameOrEmail());
        if (request.getCategory() != null) entry.setCategory(request.getCategory());
        if (request.getNotes() != null) entry.setNotes(request.getNotes());
        if (request.getIsFavorite() != null) entry.setIsFavorite(request.getIsFavorite());
        if (request.getPassword() != null && !request.getPassword().isEmpty()) {
            entry.setEncryptedPassword(encryptionService.encrypt(request.getPassword()));
            entry.setPasswordStrength(encryptionService.assessPasswordStrength(request.getPassword()));
        }

        return PasswordEntryDto.Response.from(passwordEntryRepository.save(entry));
    }

    @Transactional
    public void delete(Long userId, Long entryId) {
        PasswordEntry entry = passwordEntryRepository.findByIdAndUserId(entryId, userId)
                .orElseThrow(() -> new RuntimeException("Password entry not found"));
        passwordEntryRepository.delete(entry);
    }

    public List<PasswordEntryDto.Response> getFavorites(Long userId) {
        return passwordEntryRepository.findByUserIdAndIsFavoriteTrue(userId)
                .stream().map(PasswordEntryDto.Response::from).collect(Collectors.toList());
    }

    public PasswordEntryDto.DashboardStats getDashboardStats(Long userId) {
        PasswordEntryDto.DashboardStats stats = new PasswordEntryDto.DashboardStats();
        stats.setTotalPasswords(passwordEntryRepository.countByUserId(userId));
        stats.setWeakPasswords(passwordEntryRepository.countWeakPasswordsByUserId(userId));
        stats.setFavoritePasswords(passwordEntryRepository.findByUserIdAndIsFavoriteTrue(userId).size());

        List<PasswordEntryDto.Response> recent = passwordEntryRepository.findRecentByUserId(userId)
                .stream().limit(5).map(PasswordEntryDto.Response::from).collect(Collectors.toList());
        stats.setRecentPasswords(recent);
        return stats;
    }

    public PasswordEntryDto.SecurityAuditReport getSecurityAudit(Long userId) {
        List<PasswordEntry> all = passwordEntryRepository.findByUserId(userId);

        List<PasswordEntryDto.Response> weak = all.stream()
                .filter(e -> "WEAK".equals(e.getPasswordStrength()))
                .map(PasswordEntryDto.Response::from).collect(Collectors.toList());

        // Find reused passwords by grouping encrypted passwords
        Map<String, Long> passwordCounts = all.stream()
                .collect(Collectors.groupingBy(PasswordEntry::getEncryptedPassword, Collectors.counting()));

        List<PasswordEntryDto.Response> reused = all.stream()
                .filter(e -> passwordCounts.get(e.getEncryptedPassword()) > 1)
                .map(PasswordEntryDto.Response::from).collect(Collectors.toList());

        // Old passwords (not updated in 90 days)
        LocalDateTime threshold = LocalDateTime.now().minusDays(90);
        List<PasswordEntryDto.Response> old = all.stream()
                .filter(e -> e.getUpdatedAt() != null && e.getUpdatedAt().isBefore(threshold))
                .map(PasswordEntryDto.Response::from).collect(Collectors.toList());

        PasswordEntryDto.SecurityAuditReport report = new PasswordEntryDto.SecurityAuditReport();
        report.setWeakPasswords(weak);
        report.setReusedPasswords(reused);
        report.setOldPasswords(old);
        report.setTotalVulnerable(weak.size() + reused.size());
        return report;
    }
}
