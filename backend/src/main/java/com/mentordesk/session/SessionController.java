package com.mentordesk.session;
import com.mentordesk.session.SessionDtos.*;
import jakarta.validation.Valid;
import java.security.Principal;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController @RequestMapping("/api/sessions")
public class SessionController {
    private final SessionService sessions;
    public SessionController(SessionService sessions){this.sessions=sessions;}
    @GetMapping public List<SessionView> list(Principal p){return sessions.list(p.getName());}
    @PostMapping("/create") @ResponseStatus(HttpStatus.CREATED) public SessionView create(Principal p,@RequestBody @Valid Create request){return sessions.create(p.getName(),request);}
    @PostMapping("/join") public SessionView join(Principal p,@RequestBody @Valid Join request){return sessions.join(p.getName(),request.sessionId());}
    @PostMapping("/end") public SessionView end(Principal p,@RequestBody @Valid End request){return sessions.end(p.getName(),request.sessionId());}
    @GetMapping("/{id}") public SessionView get(Principal p,@PathVariable String id){return sessions.view(sessions.member(id,p.getName()));}
    @GetMapping("/{id}/history") public History history(Principal p,@PathVariable String id){return sessions.history(p.getName(),id);}
}
