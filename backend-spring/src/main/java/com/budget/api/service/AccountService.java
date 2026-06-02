package com.budget.api.service;

import com.budget.api.dto.request.AccountRequest;
import com.budget.api.entity.Account;
import com.budget.api.entity.User;
import com.budget.api.exception.BudgetException;
import com.budget.api.repository.AccountRepository;
import com.budget.api.repository.TransactionRepository;
import com.budget.api.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Transactional
public class AccountService {

    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getAccounts(String userId) {
        User user = getUser(userId);
        return accountRepository.findByUserOrderByCreatedAtDesc(user)
            .stream().map(this::toMap).toList();
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getAccount(String accountId, String userId) {
        User user = getUser(userId);
        Account account = accountRepository.findByIdAndUser(accountId, user)
            .orElseThrow(() -> BudgetException.notFound("계좌를 찾을 수 없습니다"));
        return toMap(account);
    }

    public Map<String, Object> createAccount(AccountRequest req, String userId) {
        User user = getUser(userId);
        if (accountRepository.countByUser(user) >= 10) {
            throw BudgetException.badRequest("계좌는 최대 10개까지 생성 가능합니다", "ACCOUNT_LIMIT_EXCEEDED");
        }

        Account account = Account.builder()
            .name(req.getName())
            .type(req.getType())
            .balance(req.getBalance() != null ? req.getBalance() : BigDecimal.ZERO)
            .color(req.getColor() != null ? req.getColor() : "#4CAF50")
            .icon(req.getIcon() != null ? req.getIcon() : "wallet")
            .user(user)
            .build();
        return toMap(accountRepository.save(account));
    }

    public Map<String, Object> updateAccount(String accountId, AccountRequest req, String userId) {
        User user = getUser(userId);
        Account account = accountRepository.findByIdAndUser(accountId, user)
            .orElseThrow(() -> BudgetException.notFound("계좌를 찾을 수 없습니다"));

        if (req.getName() != null) account.setName(req.getName());
        if (req.getType() != null) account.setType(req.getType());
        if (req.getBalance() != null) account.setBalance(req.getBalance());
        if (req.getColor() != null) account.setColor(req.getColor());
        if (req.getIcon() != null) account.setIcon(req.getIcon());

        return toMap(account);
    }

    public void deleteAccount(String accountId, String userId) {
        User user = getUser(userId);
        Account account = accountRepository.findByIdAndUser(accountId, user)
            .orElseThrow(() -> BudgetException.notFound("계좌를 찾을 수 없습니다"));

        if (transactionRepository.existsByAccountIdOrToAccountId(accountId, accountId)) {
            throw BudgetException.badRequest("거래 내역이 있는 계좌는 삭제할 수 없습니다", "ACCOUNT_HAS_TRANSACTIONS");
        }
        accountRepository.delete(account);
    }

    public void updateBalance(String accountId, BigDecimal delta) {
        Account account = accountRepository.findById(accountId)
            .orElseThrow(() -> BudgetException.notFound("계좌를 찾을 수 없습니다"));
        account.setBalance(account.getBalance().add(delta));
    }

    private User getUser(String userId) {
        return userRepository.findById(userId)
            .orElseThrow(() -> BudgetException.notFound("사용자를 찾을 수 없습니다"));
    }

    private Map<String, Object> toMap(Account a) {
        // 저장 후 재조회해서 @CreationTimestamp 반영
        Account fresh = accountRepository.findById(a.getId()).orElse(a);
        Map<String, Object> map = new HashMap<>();
        map.put("id", fresh.getId());
        map.put("name", fresh.getName());
        map.put("type", fresh.getType());
        map.put("balance", fresh.getBalance());
        map.put("color", fresh.getColor());
        map.put("icon", fresh.getIcon());
        map.put("isActive", fresh.isActive());
        map.put("createdAt", fresh.getCreatedAt() != null ? fresh.getCreatedAt().toString() : null);
        map.put("updatedAt", fresh.getUpdatedAt() != null ? fresh.getUpdatedAt().toString() : null);
        return map;
    }
}
