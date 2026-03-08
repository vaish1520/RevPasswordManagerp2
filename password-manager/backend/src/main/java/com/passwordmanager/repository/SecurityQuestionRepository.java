package com.passwordmanager.repository;

import com.passwordmanager.entity.SecurityQuestion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SecurityQuestionRepository extends JpaRepository<SecurityQuestion, Long> {
    List<SecurityQuestion> findByUserId(Long userId);
    long countByUserId(Long userId);
    void deleteByUserId(Long userId);
}
