package com.mentordesk.session;

import com.mentordesk.auth.*;
import com.mentordesk.session.SessionDtos.*;
import org.springframework.http.HttpStatus;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.server.ResponseStatusException;
import java.time.Instant;
import java.util.*;

@Service
public class SessionService {
    private final SessionRepository sessions;
    private final MessageRepository messages;
    private final CodeRepository codes;
    private final AuthService auth;
    private final SimpMessagingTemplate broker;
    public SessionService(SessionRepository sessions,MessageRepository messages,CodeRepository codes,AuthService auth,@org.springframework.context.annotation.Lazy SimpMessagingTemplate broker){
        this.sessions=sessions;this.messages=messages;this.codes=codes;this.auth=auth;this.broker=broker;
    }
    private ResponseStatusException denied(String reason){return new ResponseStatusException(HttpStatus.FORBIDDEN,reason);}
    private MentoringSession find(String id){return sessions.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Session not found"));}
    private MentoringSession lock(String id){return sessions.lockById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Session not found"));}
    public MentoringSession member(String id,String userId){
        var s=find(id);if(!s.isMember(userId))throw denied("You are not a participant in this session");return s;
    }
    private void checkWritable(MentoringSession s,String userId){
        if(!s.isMember(userId))throw denied("You are not a participant in this session");
        if(s.status().equals("ENDED")||s.status().equals("SCHEDULED"))throw denied("Session is not currently open");
    }
    public void assertWritable(String id,String userId){checkWritable(member(id,userId),userId);}
    public SessionView view(MentoringSession s){
        String mentor=auth.require(s.getMentorId()).getName();
        String student=s.getStudentId()==null?null:auth.require(s.getStudentId()).getName();
        return new SessionView(s.getId(),s.getTitle(),s.getMentorId(),mentor,s.getStudentId(),student,s.getStartsAt(),s.getEndsAt(),s.getEndedAt(),s.status(),s.getLanguage());
    }
    public List<SessionView> list(String userId){
        return sessions.findByMentorIdOrStudentIdOrderByStartsAtDesc(userId,userId).stream().map(this::view).toList();
    }
    @Transactional
    public SessionView create(String userId,Create request){
        if(auth.require(userId).getRole()!=Role.MENTOR)throw denied("Only mentors can create sessions");
        Instant now=Instant.now();
        if(request.startsAt().isBefore(now.minusSeconds(300)))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Choose a current or future start time");
        Instant start=request.startsAt().isBefore(now)?now:request.startsAt();
        var s=sessions.save(new MentoringSession(request.title().strip(),userId,start,request.durationMinutes()));
        messages.save(new ChatMessage(s.getId(),"system","MentorDesk","system","Session created. Share the private invitation with your student."));
        return view(s);
    }
    @Transactional
    public SessionView join(String userId,String id){
        var s=lock(id);
        if(s.isMember(userId))return view(s);
        if(auth.require(userId).getRole()!=Role.STUDENT)throw denied("Only students can claim an invitation");
        if(s.status().equals("ENDED"))throw denied("This invitation has expired");
        if(s.getStudentId()!=null)throw denied("This session already has a student");
        s.assignStudent(userId);sessions.save(s);
        var message=messages.save(new ChatMessage(id,"system","MentorDesk","system",auth.require(userId).getName()+" joined the session."));
        var result=view(s);
        afterCommit(id,"chat",message);afterCommit(id,"session",result);
        return result;
    }
    @Transactional
    public SessionView end(String userId,String id){
        var s=lock(id);if(!s.getMentorId().equals(userId))throw denied("Only the mentor can end the session");
        if(!s.status().equals("ENDED")){
            s.end();sessions.save(s);
            var message=messages.save(new ChatMessage(id,"system","MentorDesk","system","The mentor ended the session. Notes and code are saved."));
            afterCommit(id,"chat",message);
        }
        var result=view(s);afterCommit(id,"session",result);return result;
    }
    public History history(String userId,String id){
        var s=member(id,userId);
        return new History(view(s),messages.findBySessionIdOrderByIdAsc(id),codes.findBySessionIdOrderByIdAsc(id).stream().map(CodeUpdate::getData).toList());
    }
    @Transactional
    public void chat(String id,String userId,String text,String kind){
        var s=lock(id);checkWritable(s,userId);
        if(text==null||text.isBlank()||text.length()>8000)throw new IllegalArgumentException("Message must contain 1–8000 characters");
        if(!Set.of("text","code").contains(kind))throw new IllegalArgumentException("Invalid message type");
        var msg=messages.save(new ChatMessage(id,userId,auth.require(userId).getName(),kind,text.strip()));
        afterCommit(id,"chat",msg);
    }
    @Transactional
    public void update(String id,String userId,String data){
        var s=lock(id);checkWritable(s,userId);
        if(data==null||data.length()>1000000||data.isBlank())throw new IllegalArgumentException("Invalid or too large code update");
        Base64.getDecoder().decode(data);
        codes.save(new CodeUpdate(id,data));
        afterCommit(id,"code",Map.of("data",data,"senderId",userId));
    }
    @Transactional
    public void language(String id,String userId,String language){
        var s=lock(id);checkWritable(s,userId);
        if(!Set.of("java","javascript","typescript","python","sql","plaintext").contains(language))throw new IllegalArgumentException("Unsupported language");
        s.setLanguage(language);sessions.save(s);afterCommit(id,"session",view(s));
    }
    public void publish(String id,String type,Object payload){
        broker.convertAndSend("/topic/session/"+id,Map.of("type",type,"payload",payload));
    }
    private void afterCommit(String id,String type,Object payload){
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization(){
            @Override public void afterCommit(){publish(id,type,payload);}
        });
    }
}
