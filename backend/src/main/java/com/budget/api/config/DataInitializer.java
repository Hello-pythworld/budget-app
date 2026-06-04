package com.budget.api.config;

import com.budget.api.entity.Category;
import com.budget.api.repository.CategoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

@Configuration
@RequiredArgsConstructor
public class DataInitializer {

    private final CategoryRepository categoryRepository;

    @Bean
    public ApplicationRunner seedCategories() {
        return args -> {
            List<Object[]> defaults = List.of(
                new Object[]{"식비",   "🍽️", "#FF6B6B", "EXPENSE"},
                new Object[]{"교통",   "🚌", "#4ECDC4", "EXPENSE"},
                new Object[]{"쇼핑",   "🛍️", "#FFE66D", "EXPENSE"},
                new Object[]{"의료",   "💊", "#95E1D3", "EXPENSE"},
                new Object[]{"문화",   "🎬", "#A8E6CF", "EXPENSE"},
                new Object[]{"기타지출","📤", "#C7CEEA", "EXPENSE"},
                new Object[]{"급여",   "💰", "#FFB347", "INCOME"},
                new Object[]{"기타수입","📥", "#B19CD9", "INCOME"}
            );

            for (Object[] d : defaults) {
                String name = (String) d[0];
                if (!categoryRepository.existsByNameAndUserIsNull(name)) {
                    categoryRepository.save(Category.builder()
                        .name(name)
                        .icon((String) d[1])
                        .color((String) d[2])
                        .type((String) d[3])
                        .isSystem(true)
                        .build());
                }
            }
        };
    }
}
