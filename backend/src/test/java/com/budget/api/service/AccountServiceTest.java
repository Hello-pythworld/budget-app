package com.budget.api.service;

import com.budget.api.dto.request.AccountRequest;
import com.budget.api.entity.Account;
import com.budget.api.entity.User;
import com.budget.api.exception.BudgetException;
import com.budget.api.repository.AccountRepository;
import com.budget.api.repository.TransactionRepository;
import com.budget.api.repository.UserRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.BDDMockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("AccountService 테스트")
class AccountServiceTest {

    @InjectMocks
    private AccountService accountService;

    @Mock private AccountRepository accountRepository;
    @Mock private TransactionRepository transactionRepository;
    @Mock private UserRepository userRepository;

    private final User testUser = User.builder().id("userId").email("test@test.com").name("테스트").build();

    @Nested
    @DisplayName("계좌 목록 조회")
    class GetAccounts {

        @Test
        @DisplayName("사용자의 계좌 목록 반환")
        void getAccountsSuccess() {
            // given
            given(userRepository.findById("userId")).willReturn(Optional.of(testUser));
            Account account = Account.builder()
                .name("국민은행")
                .type("CHECKING")
                .balance(BigDecimal.valueOf(100000))
                .color("#4CAF50")
                .icon("wallet")
                .user(testUser)
                .build();
            given(accountRepository.findByUserOrderByCreatedAtDesc(testUser)).willReturn(List.of(account));

            // when
            List<Map<String, Object>> result = accountService.getAccounts("userId");

            // then
            assertThat(result).hasSize(1);
            assertThat(result.get(0)).containsEntry("name", "국민은행");
        }
    }

    @Nested
    @DisplayName("계좌 생성")
    class CreateAccount {

        @Test
        @DisplayName("계좌 10개 초과 시 예외 발생")
        void createAccountLimitExceeded() {
            // given
            given(userRepository.findById("userId")).willReturn(Optional.of(testUser));
            given(accountRepository.countByUser(testUser)).willReturn(10L);

            AccountRequest req = new AccountRequest();

            // when & then
            assertThatThrownBy(() -> accountService.createAccount(req, "userId"))
                .isInstanceOf(BudgetException.class)
                .hasMessageContaining("최대 10개");
        }

        @Test
        @DisplayName("정상 계좌 생성")
        void createAccountSuccess() {
            // given
            given(userRepository.findById("userId")).willReturn(Optional.of(testUser));
            given(accountRepository.countByUser(testUser)).willReturn(3L);

            AccountRequest req = new AccountRequest();
            Account saved = Account.builder()
                .name("신한은행")
                .type("SAVINGS")
                .balance(BigDecimal.ZERO)
                .color("#2196F3")
                .icon("wallet")
                .user(testUser)
                .build();
            given(accountRepository.save(any())).willReturn(saved);
            given(accountRepository.findById(any())).willReturn(Optional.of(saved));

            // when
            Map<String, Object> result = accountService.createAccount(req, "userId");

            // then
            assertThat(result).containsEntry("name", "신한은행");
            assertThat(result).containsEntry("type", "SAVINGS");
        }
    }

    @Nested
    @DisplayName("계좌 삭제")
    class DeleteAccount {

        @Test
        @DisplayName("거래 내역 있는 계좌 삭제 시 예외 발생")
        void deleteAccountWithTransactions() {
            // given
            Account account = Account.builder().id("accountId").user(testUser).build();
            given(userRepository.findById("userId")).willReturn(Optional.of(testUser));
            given(accountRepository.findByIdAndUser("accountId", testUser)).willReturn(Optional.of(account));
            given(transactionRepository.existsByAccountIdOrToAccountId("accountId", "accountId")).willReturn(true);

            // when & then
            assertThatThrownBy(() -> accountService.deleteAccount("accountId", "userId"))
                .isInstanceOf(BudgetException.class)
                .hasMessageContaining("거래 내역이 있는 계좌");
        }
    }
}
