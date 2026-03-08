package com.passwordmanager.controller;

import com.passwordmanager.dto.PasswordEntryDto;
import com.passwordmanager.entity.User;
import com.passwordmanager.service.AuthService;
import com.passwordmanager.service.PasswordEntryService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/passwords")
@RequiredArgsConstructor
public class PasswordEntryController {

    private final PasswordEntryService passwordEntryService;
    private final AuthService authService;

    @GetMapping
    public ResponseEntity<List<PasswordEntryDto.Response>> getAll(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String category,
            @RequestParam(required = false, defaultValue = "date") String sortBy) {
        User user = authService.getUserByUsername(userDetails.getUsername());
        return ResponseEntity.ok(passwordEntryService.getAll(user.getId(), search, category, sortBy));
    }

    @PostMapping
    public ResponseEntity<PasswordEntryDto.Response> create(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody PasswordEntryDto.CreateRequest request) {
        User user = authService.getUserByUsername(userDetails.getUsername());
        return ResponseEntity.ok(passwordEntryService.create(user, request));
    }

    @GetMapping("/{id}")
    public ResponseEntity<PasswordEntryDto.DetailResponse> getDetail(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long id) {
        User user = authService.getUserByUsername(userDetails.getUsername());
        return ResponseEntity.ok(passwordEntryService.getDetail(user.getId(), id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<PasswordEntryDto.Response> update(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long id,
            @RequestBody PasswordEntryDto.UpdateRequest request) {
        User user = authService.getUserByUsername(userDetails.getUsername());
        return ResponseEntity.ok(passwordEntryService.update(user.getId(), id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> delete(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long id) {
        User user = authService.getUserByUsername(userDetails.getUsername());
        passwordEntryService.delete(user.getId(), id);
        return ResponseEntity.ok(Map.of("message", "Password entry deleted successfully"));
    }

    @GetMapping("/favorites")
    public ResponseEntity<List<PasswordEntryDto.Response>> getFavorites(
            @AuthenticationPrincipal UserDetails userDetails) {
        User user = authService.getUserByUsername(userDetails.getUsername());
        return ResponseEntity.ok(passwordEntryService.getFavorites(user.getId()));
    }

    @PatchMapping("/{id}/favorite")
    public ResponseEntity<PasswordEntryDto.Response> toggleFavorite(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long id,
            @RequestBody Map<String, Boolean> body) {
        User user = authService.getUserByUsername(userDetails.getUsername());
        PasswordEntryDto.UpdateRequest req = new PasswordEntryDto.UpdateRequest();
        req.setIsFavorite(body.get("isFavorite"));
        return ResponseEntity.ok(passwordEntryService.update(user.getId(), id, req));
    }

    @GetMapping("/dashboard")
    public ResponseEntity<PasswordEntryDto.DashboardStats> getDashboard(
            @AuthenticationPrincipal UserDetails userDetails) {
        User user = authService.getUserByUsername(userDetails.getUsername());
        return ResponseEntity.ok(passwordEntryService.getDashboardStats(user.getId()));
    }

    @GetMapping("/security-audit")
    public ResponseEntity<PasswordEntryDto.SecurityAuditReport> getSecurityAudit(
            @AuthenticationPrincipal UserDetails userDetails) {
        User user = authService.getUserByUsername(userDetails.getUsername());
        return ResponseEntity.ok(passwordEntryService.getSecurityAudit(user.getId()));
    }
}
