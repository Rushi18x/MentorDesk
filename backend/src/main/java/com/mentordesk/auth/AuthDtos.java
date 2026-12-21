package com.mentordesk.auth;
import jakarta.validation.constraints.*;

public class AuthDtos {
    public record Register(@NotBlank @Size(max=80) String name,
        @NotBlank @Email @Size(max=160) String email,
        @NotBlank @Size(min=8,max=72) String password, @NotNull Role role) {}
    public record Login(@NotBlank @Email String email, @NotBlank @Size(max=72) String password){}
    public record User(String id,String name,String email,Role role){
        public static User from(Account a){return new User(a.getId(),a.getName(),a.getEmail(),a.getRole());}
    }
    public record AuthResponse(String token,User user){}
}
