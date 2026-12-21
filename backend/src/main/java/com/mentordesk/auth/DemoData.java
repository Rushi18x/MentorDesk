package com.mentordesk.auth;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.security.crypto.password.PasswordEncoder;

@Component
@ConditionalOnProperty(name="app.demo-seed",havingValue="true")
public class DemoData implements CommandLineRunner {
    private final AccountRepository accounts;
    private final PasswordEncoder passwords;
    public DemoData(AccountRepository accounts,PasswordEncoder passwords){this.accounts=accounts;this.passwords=passwords;}
    public void run(String... args){
        seed("Alex Morgan","mentor@mentordesk.demo",Role.MENTOR);
        seed("Sam Patel","student@mentordesk.demo",Role.STUDENT);
    }
    private void seed(String name,String email,Role role){
        if(accounts.findByEmail(email).isEmpty()) accounts.save(new Account(name,email,passwords.encode("DemoPass123!"),role));
    }
}
