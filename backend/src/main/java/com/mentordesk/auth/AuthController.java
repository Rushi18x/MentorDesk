package com.mentordesk.auth;
import com.mentordesk.auth.AuthDtos.*;
import java.security.Principal;
import java.util.Map;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class AuthController {
    private final AuthService auth;
    public AuthController(AuthService auth){this.auth=auth;}
    @PostMapping("/auth/register") @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody Register request){return auth.register(request);}
    @PostMapping("/auth/login") public AuthResponse login(@Valid @RequestBody Login request){return auth.login(request);}
    @GetMapping("/auth/me") public User me(Principal me){return User.from(auth.require(me.getName()));}
    @GetMapping("/health") public Map<String,String> health(){return Map.of("status","UP","service","MentorDesk");}
}
