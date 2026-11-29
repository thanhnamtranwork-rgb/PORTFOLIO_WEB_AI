package com.motelona.assistant.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.mockito.Mockito.mock;

import com.motelona.assistant.dto.ApiError;
import com.motelona.assistant.dto.ChatRequest;
import com.motelona.assistant.dto.ContactMessageRequest;
import com.motelona.assistant.dto.ExplainRequest;
import com.motelona.assistant.dto.MemoryRequest;
import com.motelona.assistant.dto.MessageTurn;
import jakarta.validation.Validation;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.MethodArgumentNotValidException;

class ApiExceptionHandlerValidationTest {
    @Test void invalidRequestBodyUsesClientErrorStatus() {
        ApiExceptionHandler handler = new ApiExceptionHandler();
        var response = handler.invalidBody(mock(MethodArgumentNotValidException.class));

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertEquals("INVALID_REQUEST", response.getBody().error());
    }

    @Test void chatRequestRejectsOversizedInputAndInvalidHistory() {
        try (var factory = Validation.buildDefaultValidatorFactory()) {
            ChatRequest request = new ChatRequest("bad session id", " ".repeat(3001), "en", "x".repeat(24001),
                    List.of(new MessageTurn("system", "content".repeat(300))),
                    false, false, false, "unknown", "x".repeat(181));

            var violations = factory.getValidator().validate(request);
            assertFalse(violations.isEmpty());
        }
    }

    @Test void otherPublicRequestDtosHaveFieldBounds() {
        try (var factory = Validation.buildDefaultValidatorFactory()) {
            var validator = factory.getValidator();
            assertFalse(validator.validate(new ExplainRequest("bad id", "", "x".repeat(2001), "basic", "en",
                    "", false, "home", "Home")).isEmpty());
            assertFalse(validator.validate(new MemoryRequest("session-1234", "x".repeat(801), true)).isEmpty());
            assertFalse(validator.validate(new ContactMessageRequest("A", "not-an-email", "x".repeat(201),
                    "tiny", "")).isEmpty());
        }
    }
}
