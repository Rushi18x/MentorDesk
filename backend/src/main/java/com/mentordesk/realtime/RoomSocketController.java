package com.mentordesk.realtime;

import com.mentordesk.session.SessionService;
import com.fasterxml.jackson.databind.JsonNode;
import java.security.Principal;
import java.util.Map;
import org.springframework.messaging.handler.annotation.*;
import org.springframework.messaging.simp.annotation.SendToUser;
import org.springframework.stereotype.Controller;

@Controller
public class RoomSocketController {
    private final SessionService sessions;
    public RoomSocketController(SessionService sessions){this.sessions=sessions;}
    @MessageMapping("/room/{id}/sync")
    public void sync(@DestinationVariable String id,Principal p,Map<String,String> data){
        sessions.member(id,p.getName());sessions.publish(id,"sync",Map.of("clientId",data.getOrDefault("clientId","")));
    }
    @MessageMapping("/room/{id}/chat")
    public void chat(@DestinationVariable String id,Principal p,Map<String,String> data){sessions.chat(id,p.getName(),data.get("body"),data.getOrDefault("kind","text"));}
    @MessageMapping("/room/{id}/code")
    public void code(@DestinationVariable String id,Principal p,Map<String,String> data){sessions.update(id,p.getName(),data.get("data"));}
    @MessageMapping("/room/{id}/language")
    public void language(@DestinationVariable String id,Principal p,Map<String,String> data){sessions.language(id,p.getName(),data.get("language"));}
    @MessageMapping("/room/{id}/awareness")
    public void awareness(@DestinationVariable String id,Principal p,Map<String,String> data){
        sessions.assertWritable(id,p.getName());
        String encoded=data.getOrDefault("data","");
        if(encoded.length()>32000)return;
        sessions.publish(id,"awareness",Map.of("senderId",p.getName(),"data",encoded));
    }
    @MessageMapping("/room/{id}/signal")
    public void signal(@DestinationVariable String id,Principal p,JsonNode data){
        sessions.assertWritable(id,p.getName());
        if(data.toString().length()>64000)return;
        sessions.publish(id,"signal",Map.of("senderId",p.getName(),"signal",data));
    }
    @MessageExceptionHandler
    @SendToUser("/queue/errors")
    public Map<String,String> error(Exception e){return Map.of("message","Room action failed: "+(e.getMessage()==null?"unknown error":e.getMessage()));}
}
