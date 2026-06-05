package com.budget.api.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

import java.util.List;

@Getter
@Builder
@AllArgsConstructor
public class PageResponse<T> {
    private List<T> data;
    private Pagination pagination;

    @Getter
    @Builder
    @AllArgsConstructor
    public static class Pagination {
        private int page;
        private int limit;
        private long total;
        private int totalPages;
    }

    public static <T> PageResponse<T> of(List<T> data, int page, int limit, long total) {
        int totalPages = (int) Math.ceil((double) total / limit);
        return PageResponse.<T>builder()
            .data(data)
            .pagination(Pagination.builder()
                .page(page)
                .limit(limit)
                .total(total)
                .totalPages(totalPages)
                .build())
            .build();
    }
}
