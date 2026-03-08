package com.passwordmanager.repository;

import com.passwordmanager.entity.PasswordEntry;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PasswordEntryRepository extends JpaRepository<PasswordEntry, Long> {

    List<PasswordEntry> findByUserId(Long userId);

    List<PasswordEntry> findByUserIdAndIsFavoriteTrue(Long userId);

    List<PasswordEntry> findByUserIdAndCategory(Long userId, PasswordEntry.Category category);

    @Query("SELECT p FROM PasswordEntry p WHERE p.user.id = :userId AND " +
           "(LOWER(p.accountName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(p.websiteUrl) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(p.usernameOrEmail) LIKE LOWER(CONCAT('%', :search, '%')))")
    List<PasswordEntry> searchByUserIdAndKeyword(@Param("userId") Long userId, @Param("search") String search);

    Optional<PasswordEntry> findByIdAndUserId(Long id, Long userId);

    long countByUserId(Long userId);

    @Query("SELECT COUNT(p) FROM PasswordEntry p WHERE p.user.id = :userId AND p.passwordStrength = 'WEAK'")
    long countWeakPasswordsByUserId(@Param("userId") Long userId);

    @Query("SELECT p FROM PasswordEntry p WHERE p.user.id = :userId ORDER BY p.createdAt DESC")
    List<PasswordEntry> findRecentByUserId(@Param("userId") Long userId);
}
