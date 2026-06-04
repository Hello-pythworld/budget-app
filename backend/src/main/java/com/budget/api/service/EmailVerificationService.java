package com.budget.api.service;

import com.budget.api.exception.BudgetException;
import lombok.RequiredArgsConstructor;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.Random;
import java.util.concurrent.ConcurrentHashMap;

@Service
@RequiredArgsConstructor
public class EmailVerificationService {

    private final JavaMailSender mailSender;

    // 이메일 → {코드, 만료시간, 인증완료여부}
    private final Map<String, VerificationData> store = new ConcurrentHashMap<>();

    public void sendCode(String email) {
        String code = String.format("%06d", new Random().nextInt(1_000_000));
        store.put(email, new VerificationData(code, LocalDateTime.now().plusMinutes(10), false));

        SimpleMailMessage msg = new SimpleMailMessage();
        msg.setTo(email);
        msg.setSubject("[가계부] 이메일 인증 코드");
        msg.setText("안녕하세요!\n\n인증 코드: " + code + "\n\n이 코드는 10분간 유효합니다.");

        try {
            mailSender.send(msg);
        } catch (Exception e) {
            throw BudgetException.badRequest("이메일 발송에 실패했습니다: " + e.getMessage(), "EMAIL_SEND_FAILED");
        }
    }

    public void verifyCode(String email, String inputCode) {
        VerificationData data = store.get(email);
        if (data == null) throw BudgetException.badRequest("인증 코드를 먼저 발송하세요", "CODE_NOT_FOUND");
        if (data.expiresAt.isBefore(LocalDateTime.now())) {
            store.remove(email);
            throw BudgetException.badRequest("인증 코드가 만료되었습니다. 다시 발송하세요", "CODE_EXPIRED");
        }
        if (!data.code.equals(inputCode)) throw BudgetException.badRequest("인증 코드가 올바르지 않습니다", "CODE_MISMATCH");
        store.put(email, new VerificationData(data.code, data.expiresAt, true));
    }

    public boolean isVerified(String email) {
        VerificationData data = store.get(email);
        return data != null && data.verified && data.expiresAt.isAfter(LocalDateTime.now());
    }

    public void clearCode(String email) {
        store.remove(email);
    }

    private record VerificationData(String code, LocalDateTime expiresAt, boolean verified) {}
}
