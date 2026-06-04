package com.budget.api.repository;

import com.budget.api.entity.Transaction;
import com.budget.api.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface TransactionRepository extends JpaRepository<Transaction, String> {

    Optional<Transaction> findByIdAndUser(String id, User user);

    @Query("""
        SELECT t FROM Transaction t
        WHERE t.user = :user
          AND (:startDate IS NULL OR t.date >= :startDate)
          AND (:endDate IS NULL OR t.date <= :endDate)
          AND (:type IS NULL OR t.type = :type)
          AND (:categoryId IS NULL OR t.category.id = :categoryId)
          AND (:accountId IS NULL OR t.account.id = :accountId)
          AND (:keyword IS NULL OR LOWER(t.description) LIKE LOWER(CONCAT('%', :keyword, '%')))
        ORDER BY t.date DESC, t.createdAt DESC
        """)
    Page<Transaction> findWithFilters(
        @Param("user") User user,
        @Param("startDate") LocalDate startDate,
        @Param("endDate") LocalDate endDate,
        @Param("type") String type,
        @Param("categoryId") String categoryId,
        @Param("accountId") String accountId,
        @Param("keyword") String keyword,
        Pageable pageable
    );

    @Query("SELECT t FROM Transaction t WHERE t.user = :user AND t.date >= :startDate AND t.date < :endDate")
    List<Transaction> findByUserAndDateRange(
        @Param("user") User user,
        @Param("startDate") LocalDate startDate,
        @Param("endDate") LocalDate endDate
    );

    @Query("SELECT SUM(t.amount) FROM Transaction t WHERE t.user = :user AND t.type = :type AND t.date >= :startDate AND t.date < :endDate")
    BigDecimal sumByUserAndTypeAndDateRange(
        @Param("user") User user,
        @Param("type") String type,
        @Param("startDate") LocalDate startDate,
        @Param("endDate") LocalDate endDate
    );

    boolean existsByAccountIdOrToAccountId(String accountId, String toAccountId);

    boolean existsByCategoryId(String categoryId);
}
