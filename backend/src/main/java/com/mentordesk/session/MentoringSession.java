package com.mentordesk.session;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name="sessions")
public class MentoringSession {
    @Id private String id;
    @Column(nullable=false,length=120) private String title;
    @Column(nullable=false) private String mentorId;
    private String studentId;
    @Column(nullable=false) private Instant startsAt;
    @Column(nullable=false) private Instant endsAt;
    private Instant endedAt;
    @Column(nullable=false,length=24) private String language="java";

    protected MentoringSession(){}
    public MentoringSession(String title,String mentorId,Instant startsAt,int duration){
        this.id=UUID.randomUUID().toString();this.title=title;this.mentorId=mentorId;
        this.startsAt=startsAt;this.endsAt=startsAt.plusSeconds(duration*60L);
    }
    public String getId(){return id;}
    public String getTitle(){return title;}
    public String getMentorId(){return mentorId;}
    public String getStudentId(){return studentId;}
    public Instant getStartsAt(){return startsAt;}
    public Instant getEndsAt(){return endsAt;}
    public Instant getEndedAt(){return endedAt;}
    public String getLanguage(){return language;}
    public void setLanguage(String language){this.language=language;}
    public void assignStudent(String id){this.studentId=id;}
    public void end(){this.endedAt=Instant.now();}
    public boolean isMember(String id){return mentorId.equals(id)||id.equals(studentId);}
    public String status(){
        Instant now=Instant.now();
        if(endedAt!=null||!now.isBefore(endsAt))return "ENDED";
        if(now.isBefore(startsAt))return "SCHEDULED";
        return studentId==null?"WAITING":"LIVE";
    }
}
