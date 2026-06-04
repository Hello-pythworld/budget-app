package com.budget.api.controller;

import com.budget.api.dto.response.ApiResponse;
import com.budget.api.service.OcrService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/transactions/ocr")
@RequiredArgsConstructor
public class OcrController {

    private final OcrService ocrService;

    @PostMapping(consumes = "multipart/form-data")
    public ApiResponse<?> ocr(
        @RequestPart("image") MultipartFile image,
        @AuthenticationPrincipal UserDetails user
    ) {
        return ApiResponse.ok(ocrService.extractFromReceipt(image));
    }
}
