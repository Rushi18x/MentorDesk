package com.mentordesk.session;
import jakarta.persistence.*;
import java.time.Instant;

@Entity @Table(name="messages",indexes=@Index(columnList="sessionId,id"))
public class ChatMessage {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
    @Column(nullable=false) private String sessionId;
    @Column(nullable=false) private String senderId;
    @Column(nullable=false) private String senderName;
    @Column(nullable=false,length=16) private String kind;
    @Column(nullable=false,columnDefinition="TEXT") private String body;
    @Column(nullable=false) private Instant sentAt;
    protected ChatMessage(){}
    public ChatMessage(String sessionId,String senderId,String senderName,String kind,String body){
        this.sessionId=sessionId;this.senderId=senderId;this.senderName=senderName;this.kind=kind;this.body=body;this.sentAt=Instant.now();
    }
    public Long getId(){return id;}
    public String getSessionId(){return sessionId;}
    public String getSenderId(){return senderId;}
    public String getSenderName(){return senderName;}
    public String getKind(){return kind;}
    public String getBody(){return body;}
    public Instant getSentAt(){return sentAt;}
}
