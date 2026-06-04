package com.budget.api.service;

import com.budget.api.entity.*;
import com.budget.api.exception.BudgetException;
import com.budget.api.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class RecurringTransactionService {

    private final RecurringTransactionRepository recurringRepo;
    private final TransactionRepository transactionRepo;
    private final AccountRepository accountRepo;
    private final CategoryRepository categoryRepo;
    private final UserRepository userRepo;

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getAll(String userId) {
        User user = getUser(userId);
        return recurringRepo.findByUserOrderByCreatedAtDesc(user).stream().map(this::toMap).toList();
    }

    public Map<String, Object> create(String userId, Map<String, Object> req) {
        User user = getUser(userId);
        Account account = accountRepo.findByIdAndUser((String) req.get("accountId"), user)
            .orElseThrow(() -> BudgetException.notFound("계좌를 찾을 수 없습니다"));
        Category category = req.get("categoryId") != null
            ? categoryRepo.findById((String) req.get("categoryId")).orElse(null) : null;

        String frequency = (String) req.get("frequency");
        int dayOfMonth = req.get("dayOfMonth") != null ? (int) req.get("dayOfMonth") : 1;
        LocalDate nextDate = calcNextDate(frequency, dayOfMonth, LocalDate.now());

        RecurringTransaction rt = RecurringTransaction.builder()
            .type((String) req.get("type"))
            .amount(new BigDecimal(req.get("amount").toString()))
            .description((String) req.get("description"))
            .frequency(frequency)
            .dayOfMonth(dayOfMonth)
            .nextExecuteDate(nextDate)
            .user(user)
            .account(account)
            .category(category)
            .build();

        return toMap(recurringRepo.save(rt));
    }

    public Map<String, Object> update(String id, String userId, Map<String, Object> req) {
        User user = getUser(userId);
        RecurringTransaction rt = recurringRepo.findByIdAndUser(id, user)
            .orElseThrow(() -> BudgetException.notFound("반복 거래를 찾을 수 없습니다"));

        if (req.get("amount") != null) rt.setAmount(new BigDecimal(req.get("amount").toString()));
        if (req.get("description") != null) rt.setDescription((String) req.get("description"));
        if (req.get("isActive") != null) rt.setActive((boolean) req.get("isActive"));
        if (req.get("dayOfMonth") != null) {
            rt.setDayOfMonth((int) req.get("dayOfMonth"));
            rt.setNextExecuteDate(calcNextDate(rt.getFrequency(), rt.getDayOfMonth(), LocalDate.now()));
        }
        return toMap(rt);
    }

    public void delete(String id, String userId) {
        User user = getUser(userId);
        RecurringTransaction rt = recurringRepo.findByIdAndUser(id, user)
            .orElseThrow(() -> BudgetException.notFound("반복 거래를 찾을 수 없습니다"));
        recurringRepo.delete(rt);
    }

    // 매일 자정 자동 실행
    @Scheduled(cron = "0 0 0 * * *")
    public void executeScheduled() {
        List<RecurringTransaction> pending = recurringRepo
            .findByIsActiveTrueAndNextExecuteDateLessThanEqual(LocalDate.now());

        for (RecurringTransaction rt : pending) {
            try {
                Transaction tx = Transaction.builder()
                    .type(rt.getType())
                    .amount(rt.getAmount())
                    .date(LocalDate.now())
                    .description("[자동] " + (rt.getDescription() != null ? rt.getDescription() : "반복 거래"))
                    .user(rt.getUser())
                    .account(rt.getAccount())
                    .category(rt.getCategory())
                    .build();
                transactionRepo.save(tx);

                // 잔액 업데이트
                Account acc = rt.getAccount();
                if ("INCOME".equals(rt.getType())) acc.setBalance(acc.getBalance().add(rt.getAmount()));
                else if ("EXPENSE".equals(rt.getType())) acc.setBalance(acc.getBalance().subtract(rt.getAmount()));

                rt.setLastExecutedDate(LocalDate.now());
                rt.setNextExecuteDate(calcNextDate(rt.getFrequency(), rt.getDayOfMonth(), LocalDate.now()));
                log.info("반복 거래 자동 실행: {} ({})", rt.getDescription(), rt.getAmount());
            } catch (Exception e) {
                log.error("반복 거래 실행 실패: {}", rt.getId(), e);
            }
        }
    }

    private LocalDate calcNextDate(String frequency, int dayOfMonth, LocalDate from) {
        return switch (frequency) {
            case "DAILY" -> from.plusDays(1);
            case "WEEKLY" -> from.plusWeeks(1);
            case "YEARLY" -> from.plusYears(1);
            default -> { // MONTHLY
                LocalDate next = from.plusMonths(1).withDayOfMonth(
                    Math.min(dayOfMonth, from.plusMonths(1).lengthOfMonth()));
                yield next;
            }
        };
    }

    private User getUser(String userId) {
        return userRepo.findById(userId).orElseThrow(() -> BudgetException.notFound("사용자를 찾을 수 없습니다"));
    }

    private Map<String, Object> toMap(RecurringTransaction rt) {
        Map<String, Object> map = new HashMap<>();
        map.put("id", rt.getId());
        map.put("type", rt.getType());
        map.put("amount", rt.getAmount());
        map.put("description", rt.getDescription());
        map.put("frequency", rt.getFrequency());
        map.put("dayOfMonth", rt.getDayOfMonth());
        map.put("nextExecuteDate", rt.getNextExecuteDate().toString());
        map.put("lastExecutedDate", rt.getLastExecutedDate() != null ? rt.getLastExecutedDate().toString() : null);
        map.put("isActive", rt.isActive());
        map.put("accountId", rt.getAccount().getId());
        map.put("accountName", rt.getAccount().getName());
        map.put("categoryId", rt.getCategory() != null ? rt.getCategory().getId() : null);
        map.put("categoryName", rt.getCategory() != null ? rt.getCategory().getName() : null);
        map.put("categoryIcon", rt.getCategory() != null ? rt.getCategory().getIcon() : null);
        return map;
    }
}
