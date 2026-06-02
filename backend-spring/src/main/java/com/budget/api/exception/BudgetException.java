package com.budget.api.exception;

import lombok.Getter;
import org.springframework.http.HttpStatus;

@Getter
public class BudgetException extends RuntimeException {
    private final HttpStatus status;
    private final String code;

    public BudgetException(HttpStatus status, String message, String code) {
        super(message);
        this.status = status;
        this.code = code;
    }

    public static BudgetException notFound(String message) {
        return new BudgetException(HttpStatus.NOT_FOUND, message, "NOT_FOUND");
    }

    public static BudgetException badRequest(String message, String code) {
        return new BudgetException(HttpStatus.BAD_REQUEST, message, code);
    }

    public static BudgetException unauthorized(String message, String code) {
        return new BudgetException(HttpStatus.UNAUTHORIZED, message, code);
    }

    public static BudgetException conflict(String message, String code) {
        return new BudgetException(HttpStatus.CONFLICT, message, code);
    }
}
