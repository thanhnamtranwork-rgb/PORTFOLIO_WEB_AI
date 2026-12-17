package com.motelona.assistant.service;

public class AiUnavailableException extends RuntimeException {
    private final Integer httpStatusCode;

    public AiUnavailableException(String message) { this(message, null, null); }
    public AiUnavailableException(String message, Throwable cause) { this(message, null, cause); }
    public AiUnavailableException(String message, Integer httpStatusCode) { this(message, httpStatusCode, null); }

    private AiUnavailableException(String message, Integer httpStatusCode, Throwable cause) {
        super(message, cause);
        this.httpStatusCode = httpStatusCode;
    }

    public Integer httpStatusCode() { return httpStatusCode; }
}
