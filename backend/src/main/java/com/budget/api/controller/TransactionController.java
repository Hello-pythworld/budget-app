package com.budget.api.controller;

import com.budget.api.dto.request.TransactionRequest;
import com.budget.api.dto.response.ApiResponse;
import com.budget.api.service.TransactionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/transactions")
@RequiredArgsConstructor
public class TransactionController {

    private final TransactionService transactionService;

    @Value("${upload.dir:./uploads}")
    private String uploadDir;

    @GetMapping
    public ApiResponse<?> getTransactions(
        @AuthenticationPrincipal UserDetails user,
        @RequestParam(required = false) String startDate,
        @RequestParam(required = false) String endDate,
        @RequestParam(required = false) String type,
        @RequestParam(required = false) String categoryId,
        @RequestParam(required = false) String accountId,
        @RequestParam(required = false) String keyword,
        @RequestParam(defaultValue = "1") int page,
        @RequestParam(defaultValue = "20") int limit
    ) {
        return ApiResponse.ok(transactionService.getTransactions(
            user.getUsername(), startDate, endDate, type, categoryId, accountId, keyword, page, limit));
    }

    @GetMapping("/{transactionId}")
    public ApiResponse<?> getTransaction(@PathVariable String transactionId,
                                         @AuthenticationPrincipal UserDetails user) {
        return ApiResponse.ok(transactionService.getTransaction(transactionId, user.getUsername()));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<?> createTransaction(
        @Valid @RequestBody TransactionRequest req,
        @AuthenticationPrincipal UserDetails user
    ) {
        return ApiResponse.ok(transactionService.createTransaction(req, user.getUsername(), null), "거래가 생성되었습니다");
    }

    @PostMapping(value = "/{transactionId}/receipt", consumes = "multipart/form-data")
    public ApiResponse<?> uploadReceipt(
        @PathVariable String transactionId,
        @RequestPart("receipt") MultipartFile receipt,
        @AuthenticationPrincipal UserDetails user
    ) throws IOException {
        String receiptUrl = saveReceipt(receipt);
        return ApiResponse.ok(transactionService.updateTransaction(transactionId, new TransactionRequest(), user.getUsername(), receiptUrl));
    }

    @PutMapping("/{transactionId}")
    public ApiResponse<?> updateTransaction(
        @PathVariable String transactionId,
        @RequestBody TransactionRequest req,
        @AuthenticationPrincipal UserDetails user
    ) {
        return ApiResponse.ok(transactionService.updateTransaction(transactionId, req, user.getUsername(), null), "거래가 수정되었습니다");
    }

    @DeleteMapping("/{transactionId}")
    public ApiResponse<?> deleteTransaction(@PathVariable String transactionId,
                                            @AuthenticationPrincipal UserDetails user) {
        transactionService.deleteTransaction(transactionId, user.getUsername());
        return ApiResponse.ok(null, "거래가 삭제되었습니다");
    }

    private String saveReceipt(MultipartFile file) throws IOException {
        if (file == null || file.isEmpty()) return null;
        Path dir = Paths.get(uploadDir, "receipts");
        Files.createDirectories(dir);
        String filename = UUID.randomUUID() + "_" + file.getOriginalFilename();
        Files.copy(file.getInputStream(), dir.resolve(filename));
        return "/uploads/receipts/" + filename;
    }
}
