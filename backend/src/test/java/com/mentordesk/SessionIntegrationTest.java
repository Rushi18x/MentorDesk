package com.mentordesk;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.mentordesk.session.SessionService;
import java.time.Instant;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.http.MediaType;
import org.springframework.web.server.ResponseStatusException;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties={"spring.datasource.url=jdbc:h2:mem:mentordesk_test;MODE=PostgreSQL;DB_CLOSE_DELAY=-1","spring.jpa.hibernate.ddl-auto=create-drop","app.demo-seed=false"})
@AutoConfigureMockMvc
class SessionIntegrationTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired SessionService sessions;

    private JsonNode postJson(String path,String token,Map<String,Object> body,int expected) throws Exception{
        var req=post(path).contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body));
        if(token!=null)req.header("Authorization","Bearer "+token);
        return json.readTree(mvc.perform(req).andExpect(status().is(expected)).andReturn().getResponse().getContentAsString());
    }
    private JsonNode register(String name,String email,String role)throws Exception{
        return postJson("/api/auth/register",null,Map.of("name",name,"email",email,"password","TestPass123!","role",role),201);
    }
    @Test void sessionLifecycleAndAccess()throws Exception{
        var mentor=register("Mentor","mentor@example.test","MENTOR");
        var student=register("Student","student@example.test","STUDENT");
        var stranger=register("Other Student","other@example.test","STUDENT");
        String m=mentor.get("token").asText(),s=student.get("token").asText(),o=stranger.get("token").asText();
        String studentId=student.get("user").get("id").asText();
        mvc.perform(get("/api/sessions")).andExpect(status().isUnauthorized());
        var body=Map.<String,Object>of("title","Collections","startsAt",Instant.now().toString(),"durationMinutes",45);
        postJson("/api/sessions/create",s,body,403);
        String id=postJson("/api/sessions/create",m,body,201).get("id").asText();
        mvc.perform(get("/api/sessions/"+id).header("Authorization","Bearer "+o)).andExpect(status().isForbidden());
        postJson("/api/sessions/join",s,Map.of("sessionId",id),200);
        postJson("/api/sessions/join",o,Map.of("sessionId",id),403);
        sessions.chat(id,studentId,"Hello mentor","text");
        sessions.update(id,studentId,"AAA=");
        mvc.perform(get("/api/sessions/"+id+"/history").header("Authorization","Bearer "+m))
            .andExpect(status().isOk()).andExpect(jsonPath("$.messages[2].body").value("Hello mentor")).andExpect(jsonPath("$.updates[0]").value("AAA="));
        postJson("/api/sessions/end",s,Map.of("sessionId",id),403);
        postJson("/api/sessions/end",m,Map.of("sessionId",id),200);
        assertThrows(ResponseStatusException.class,()->sessions.chat(id,studentId,"too late","text"));
    }
}
