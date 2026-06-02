package com.budget.api.repository;

import com.budget.api.entity.Category;
import com.budget.api.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CategoryRepository extends JpaRepository<Category, String> {

    @Query("SELECT c FROM Category c WHERE c.user IS NULL OR c.user = :user ORDER BY c.isSystem DESC, c.createdAt ASC")
    List<Category> findAllByUserOrSystem(@Param("user") User user);

    Optional<Category> findByIdAndUser(String id, User user);

    long countByUser(User user);

    boolean existsByNameAndUserIsNull(String name);
}
