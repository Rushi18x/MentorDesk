package com.mentordesk.session;
import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.List;

public class SessionDtos {
    public record Create(@NotBlank @Size(max=120) String title, @NotNull Instant startsAt,@Min(5) @Max(180) int durationMinutes){}
    public record Join(@NotBlank String sessionId){}
    public record End(@NotBlank String sessionId){}
    public record SessionView(String id,String title,String mentorId,String mentorName,String studentId,String studentName,
        Instant startsAt,Instant endsAt,Instant endedAt,String status,String language){}
    public record History(SessionView session,List<ChatMessage> messages,List<String> updates){}
}
