package com.budget.api.service;

import com.budget.api.dto.request.TransactionRequest;
import com.budget.api.entity.Account;
import com.budget.api.entity.Category;
import com.budget.api.entity.Transaction;
import com.budget.api.entity.User;
import com.budget.api.exception.BudgetException;
import com.budget.api.repository.AccountRepository;
import com.budget.api.repository.CategoryRepository;
import com.budget.api.repository.TransactionRepository;
import com.budget.api.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Transactional
public class TransactionService {

    private final TransactionRepository transactionRepository;
    private final AccountRepository accountRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public Map<String, Object> getTransactions(String userId, String startDate, String endDate,
                                               String type, String categoryId, String accountId,
                                               String keyword, int page, int limit) {
        User user = getUser(userId);
        LocalDate start = startDate != null ? LocalDate.parse(startDate) : null;
        LocalDate end = endDate != null ? LocalDate.parse(endDate) : null;
        String kw = (keyword != null && !keyword.isBlank()) ? keyword : null;

        Page<Transaction> result = transactionRepository.findWithFilters(
            user, start, end, type, categoryId, accountId, kw,
            PageRequest.of(page - 1, limit)
        );

        return Map.of(
            "data", result.getContent().stream().map(this::toMap).toList(),
            "pagination", Map.of(
                "page", page,
                "limit", limit,
                "total", result.getTotalElements(),
                "totalPages", result.getTotalPages()
            )
        );
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getTransaction(String transactionId, String userId) {
        User user = getUser(userId);
        Transaction tx = transactionRepository.findByIdAndUser(transactionId, user)
            .orElseThrow(() -> BudgetException.notFound("거래를 찾을 수 없습니다"));
        return toMap(tx);
    }

    public Map<String, Object> createTransaction(TransactionRequest req, String userId, String receiptUrl) {
        User user = getUser(userId);
        Account account = getAccount(req.getAccountId(), user);
        Category category = req.getCategoryId() != null ? getCategory(req.getCategoryId()) : null;
        Account toAccount = null;

        if ("TRANSFER".equals(req.getType())) {
            if (req.getToAccountId() == null) {
                throw BudgetException.badRequest("이체 시 대상 계좌는 필수입니다", "VALIDATION_ERROR");
            }
            toAccount = getAccount(req.getToAccountId(), user);
        }

        Transaction tx = Transaction.builder()
            .type(req.getType())
            .amount(req.getAmount())
            .date(LocalDate.parse(req.getDate()))
            .description(req.getDescription())
            .receiptUrl(receiptUrl)
            .user(user)
            .account(account)
            .toAccount(toAccount)
            .category(category)
            .build();
        transactionRepository.save(tx);

        updateBalance(account, toAccount, req.getType(), req.getAmount());
        return toMap(tx);
    }

    public Map<String, Object> updateTransaction(String transactionId, TransactionRequest req,
                                                 String userId, String receiptUrl) {
        User user = getUser(userId);
        Transaction tx = transactionRepository.findByIdAndUser(transactionId, user)
            .orElseThrow(() -> BudgetException.notFound("거래를 찾을 수 없습니다"));

        // 기존 잔액 원상복구
        revertBalance(tx);

        if (req.getType() != null) tx.setType(req.getType());
        if (req.getAmount() != null) tx.setAmount(req.getAmount());
        if (req.getDate() != null) tx.setDate(LocalDate.parse(req.getDate()));
        if (req.getDescription() != null) tx.setDescription(req.getDescription());
        if (req.getAccountId() != null) tx.setAccount(getAccount(req.getAccountId(), user));
        if (req.getCategoryId() != null) tx.setCategory(getCategory(req.getCategoryId()));
        if (req.getToAccountId() != null) tx.setToAccount(getAccount(req.getToAccountId(), user));
        if (receiptUrl != null) tx.setReceiptUrl(receiptUrl);

        updateBalance(tx.getAccount(), tx.getToAccount(), tx.getType(), tx.getAmount());
        return toMap(tx);
    }

    public void deleteTransaction(String transactionId, String userId) {
        User user = getUser(userId);
        Transaction tx = transactionRepository.findByIdAndUser(transactionId, user)
            .orElseThrow(() -> BudgetException.notFound("거래를 찾을 수 없습니다"));
        revertBalance(tx);
        transactionRepository.delete(tx);
    }

    private void updateBalance(Account account, Account toAccount, String type, BigDecimal amount) {
        if ("INCOME".equals(type)) {
            account.setBalance(account.getBalance().add(amount));
        } else if ("EXPENSE".equals(type)) {
            account.setBalance(account.getBalance().subtract(amount));
        } else if ("TRANSFER".equals(type) && toAccount != null) {
            account.setBalance(account.getBalance().subtract(amount));
            toAccount.setBalance(toAccount.getBalance().add(amount));
        }
    }

    private void revertBalance(Transaction tx) {
        if ("INCOME".equals(tx.getType())) {
            tx.getAccount().setBalance(tx.getAccount().getBalance().subtract(tx.getAmount()));
        } else if ("EXPENSE".equals(tx.getType())) {
            tx.getAccount().setBalance(tx.getAccount().getBalance().add(tx.getAmount()));
        } else if ("TRANSFER".equals(tx.getType()) && tx.getToAccount() != null) {
            tx.getAccount().setBalance(tx.getAccount().getBalance().add(tx.getAmount()));
            tx.getToAccount().setBalance(tx.getToAccount().getBalance().subtract(tx.getAmount()));
        }
    }

    private User getUser(String userId) {
        return userRepository.findById(userId)
            .orElseThrow(() -> BudgetException.notFound("사용자를 찾을 수 없습니다"));
    }

    private Account getAccount(String accountId, User user) {
        return accountRepository.findByIdAndUser(accountId, user)
            .orElseThrow(() -> BudgetException.notFound("계좌를 찾을 수 없습니다"));
    }

    private Category getCategory(String categoryId) {
        return categoryRepository.findById(categoryId)
            .orElseThrow(() -> BudgetException.notFound("카테고리를 찾을 수 없습니다"));
    }

    private Map<String, Object> toMap(Transaction tx) {
        Map<String, Object> map = new HashMap<>();
        map.put("id", tx.getId());
        map.put("type", tx.getType());
        map.put("amount", tx.getAmount());
        map.put("date", tx.getDate().toString());
        map.put("description", tx.getDescription());
        map.put("receiptUrl", tx.getReceiptUrl());
        map.put("accountId", tx.getAccount().getId());
        map.put("toAccountId", tx.getToAccount() != null ? tx.getToAccount().getId() : null);
        map.put("categoryId", tx.getCategory() != null ? tx.getCategory().getId() : null);
        map.put("categoryName", tx.getCategory() != null ? tx.getCategory().getName() : null);
        map.put("categoryIcon", tx.getCategory() != null ? tx.getCategory().getIcon() : null);
        map.put("createdAt", tx.getCreatedAt() != null ? tx.getCreatedAt().toString() : null);
        return map;
    }
}
