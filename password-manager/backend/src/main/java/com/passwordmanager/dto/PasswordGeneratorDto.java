package com.passwordmanager.dto;

import lombok.Data;

public class PasswordGeneratorDto {

    @Data
    public static class GenerateRequest {
        private int length = 16;
        private boolean includeUppercase = true;
        private boolean includeLowercase = true;
        private boolean includeNumbers = true;
        private boolean includeSpecial = true;
        private boolean excludeSimilar = false;
    }

    @Data
    public static class GeneratedPasswordResponse {
        private String password;
        private String strength;
    }
}
