package com.budget.api.controller;

import com.budget.api.dto.response.ApiResponse;
import com.budget.api.service.CsvImportService;
import lombok.RequiredArgsConstructor;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@Tag(name = "CSV 임포트", description = "카드/은행 명세서 CSV 가져오기 API")
@RestController
@RequestMapping("/api/v1/transactions/import")
@RequiredArgsConstructor
public class CsvImportController {

    private final CsvImportService csvImportService;

    // 1단계: CSV 파싱 + 미리보기
    @PostMapping(value = "/preview", consumes = "multipart/form-data")
    public ApiResponse<?> preview(@RequestPart("file") MultipartFile file,
                                  @AuthenticationPrincipal UserDetails user) {
        return ApiResponse.ok(csvImportService.parseCsv(file));
    }

    // 2단계: 미리보기 확인 후 저장
    @PostMapping("/confirm")
    public ApiResponse<?> confirm(@RequestBody Map<String, Object> req,
                                  @AuthenticationPrincipal UserDetails user) {
        String accountId = (String) req.get("accountId");
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> rows = (List<Map<String, Object>>) req.get("rows");
        return ApiResponse.ok(csvImportService.importTransactions(user.getUsername(), accountId, rows), "가져오기 완료");
    }
}
