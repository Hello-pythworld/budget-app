package com.budget.api.service;

import com.budget.api.entity.*;
import com.budget.api.exception.BudgetException;
import com.budget.api.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.math.BigDecimal;
import java.nio.charset.Charset;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
@RequiredArgsConstructor
@Transactional
public class CsvImportService {

    private final TransactionRepository transactionRepository;
    private final AccountRepository accountRepository;
    private final UserRepository userRepository;

    // CSV 파싱 (미리보기용)
    public List<Map<String, Object>> parseCsv(MultipartFile file) {
        List<Map<String, Object>> result = new ArrayList<>();
        try {
            // EUC-KR, UTF-8 두 가지 인코딩 시도
            String content = tryReadContent(file);
            String[] lines = content.split("\n");

            if (lines.length < 2) throw BudgetException.badRequest("CSV 파일에 데이터가 없습니다", "EMPTY_FILE");

            // 헤더 파싱
            String[] headers = lines[0].split(",");
            headers = Arrays.stream(headers).map(h -> h.trim().replace("\"", "")).toArray(String[]::new);

            // 날짜·금액·설명 컬럼 자동 감지
            int dateIdx = findColumn(headers, "날짜", "거래일", "거래일자", "date");
            int amountIdx = findColumn(headers, "금액", "거래금액", "출금금액", "입금금액", "amount");
            int descIdx = findColumn(headers, "내용", "적요", "거래내용", "description", "가맹점명");

            if (dateIdx < 0 || amountIdx < 0) {
                throw BudgetException.badRequest("날짜 또는 금액 컬럼을 찾을 수 없습니다. 헤더: " + String.join(", ", headers), "INVALID_FORMAT");
            }

            for (int i = 1; i < Math.min(lines.length, 101); i++) {
                String line = lines[i].trim();
                if (line.isEmpty()) continue;
                String[] cols = parseCsvLine(line);

                try {
                    String dateStr = getCol(cols, dateIdx).replaceAll("[./-]", "-");
                    String amountStr = getCol(cols, amountIdx).replaceAll("[^0-9.-]", "");
                    String desc = descIdx >= 0 ? getCol(cols, descIdx) : "";

                    if (dateStr.isEmpty() || amountStr.isEmpty()) continue;

                    BigDecimal amount = new BigDecimal(amountStr);
                    String type = amount.compareTo(BigDecimal.ZERO) >= 0 ? "INCOME" : "EXPENSE";
                    amount = amount.abs();

                    Map<String, Object> row = new HashMap<>();
                    row.put("date", parseDate(dateStr));
                    row.put("amount", amount);
                    row.put("type", type);
                    row.put("description", desc);
                    result.add(row);
                } catch (Exception ignored) {}
            }
        } catch (BudgetException e) {
            throw e;
        } catch (Exception e) {
            throw BudgetException.badRequest("CSV 파일 파싱 실패: " + e.getMessage(), "PARSE_ERROR");
        }
        return result;
    }

    // 거래 일괄 저장
    public Map<String, Object> importTransactions(String userId, String accountId, List<Map<String, Object>> rows) {
        User user = userRepository.findById(userId).orElseThrow(() -> BudgetException.notFound("사용자를 찾을 수 없습니다"));
        Account account = accountRepository.findByIdAndUser(accountId, user).orElseThrow(() -> BudgetException.notFound("계좌를 찾을 수 없습니다"));

        int count = 0;
        for (Map<String, Object> row : rows) {
            try {
                Transaction tx = Transaction.builder()
                    .type((String) row.get("type"))
                    .amount(new BigDecimal(row.get("amount").toString()))
                    .date(LocalDate.parse((String) row.get("date")))
                    .description((String) row.get("description"))
                    .user(user)
                    .account(account)
                    .build();
                transactionRepository.save(tx);

                // 잔액 업데이트
                BigDecimal amount = tx.getAmount();
                if ("INCOME".equals(tx.getType())) account.setBalance(account.getBalance().add(amount));
                else account.setBalance(account.getBalance().subtract(amount));
                count++;
            } catch (Exception ignored) {}
        }
        return Map.of("imported", count, "total", rows.size());
    }

    private String tryReadContent(MultipartFile file) throws Exception {
        // EUC-KR 우선 시도 (국내 카드사 대부분 EUC-KR)
        try {
            return new String(file.getBytes(), Charset.forName("EUC-KR"));
        } catch (Exception e) {
            return new String(file.getBytes(), Charset.forName("UTF-8"));
        }
    }

    private int findColumn(String[] headers, String... candidates) {
        for (String candidate : candidates) {
            for (int i = 0; i < headers.length; i++) {
                if (headers[i].toLowerCase().contains(candidate.toLowerCase())) return i;
            }
        }
        return -1;
    }

    private String getCol(String[] cols, int idx) {
        if (idx < 0 || idx >= cols.length) return "";
        return cols[idx].trim().replace("\"", "");
    }

    private String[] parseCsvLine(String line) {
        List<String> result = new ArrayList<>();
        boolean inQuotes = false;
        StringBuilder cur = new StringBuilder();
        for (char c : line.toCharArray()) {
            if (c == '"') inQuotes = !inQuotes;
            else if (c == ',' && !inQuotes) { result.add(cur.toString()); cur = new StringBuilder(); }
            else cur.append(c);
        }
        result.add(cur.toString());
        return result.toArray(new String[0]);
    }

    private String parseDate(String raw) {
        String[] formats = { "yyyy-MM-dd", "yyyy.MM.dd", "yyyyMMdd", "yy-MM-dd", "MM/dd/yyyy" };
        for (String fmt : formats) {
            try { return LocalDate.parse(raw, DateTimeFormatter.ofPattern(fmt)).toString(); }
            catch (Exception ignored) {}
        }
        return raw;
    }
}
