package com.mentordesk.auth;

import com.mentordesk.auth.AuthDtos.*;
import java.time.Instant;
import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AuthService {
    private final AccountRepository accounts;
    private final PasswordEncoder passwords;
    private final JwtEncoder encoder;
    public AuthService(AccountRepository accounts,PasswordEncoder passwords,JwtEncoder encoder){
        this.accounts=accounts;this.passwords=passwords;this.encoder=encoder;
    }
    public Account require(String id){return accounts.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Account not found"));}
    private String normalize(String email){return email.strip().toLowerCase(Locale.ROOT);}
    public AuthResponse register(Register request){
        String email=normalize(request.email());
        if(accounts.findByEmail(email).isPresent()) throw new ResponseStatusException(HttpStatus.CONFLICT,"Email is already registered");
        Account a=accounts.save(new Account(request.name().strip(),email,passwords.encode(request.password()),request.role()));
        return token(a);
    }
    public AuthResponse login(Login request){
        Account a=accounts.findByEmail(normalize(request.email())).orElseThrow(()->new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Incorrect email or password"));
        if(!passwords.matches(request.password(),a.getPasswordHash())) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Incorrect email or password");
        return token(a);
    }
    private AuthResponse token(Account a){
        Instant now=Instant.now();
        JwtClaimsSet claims=JwtClaimsSet.builder().issuer("mentordesk").subject(a.getId()).issuedAt(now).expiresAt(now.plusSeconds(8*3600)).claim("role",a.getRole().name()).build();
        String token=encoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(),claims)).getTokenValue();
        return new AuthResponse(token,User.from(a));
    }
}
