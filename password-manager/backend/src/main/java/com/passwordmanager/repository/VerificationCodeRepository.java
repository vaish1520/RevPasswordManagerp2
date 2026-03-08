package com.passwordmanager.repository;

import com.passwordmanager.entity.VerificationCode;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Optional;

@Repository
public interface VerificationCodeRepository extends JpaRepository<VerificationCode, Long> {

    Optional<VerificationCode> findByCodeAndTypeAndIsUsedFalse(String code, VerificationCode.CodeType type);

    Optional<VerificationCode> findByUserIdAndTypeAndIsUsedFalse(Long userId, VerificationCode.CodeType type);

    @Modifying
    @Transactional
    @Query("DELETE FROM VerificationCode v WHERE v.expiresAt < :now")
    void deleteExpiredCodes(@Param("now") LocalDateTime now);

    @Modifying
    @Transactional
    @Query("UPDATE VerificationCode v SET v.isUsed = true WHERE v.userId = :userId AND v.type = :type")
    void invalidateAllCodesForUser(@Param("userId") Long userId, @Param("type") VerificationCode.CodeType type);
}
