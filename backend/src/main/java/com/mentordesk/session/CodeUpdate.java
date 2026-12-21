package com.mentordesk.session;
import jakarta.persistence.*;

@Entity @Table(name="code_updates", indexes=@Index(columnList="sessionId,id"))
public class CodeUpdate {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
    @Column(nullable=false) private String sessionId;
    @Column(nullable=false,columnDefinition="TEXT") private String data;
    protected CodeUpdate(){}
    public CodeUpdate(String sessionId,String data){this.sessionId=sessionId;this.data=data;}
    public Long getId(){return id;}
    public String getData(){return data;}
}
