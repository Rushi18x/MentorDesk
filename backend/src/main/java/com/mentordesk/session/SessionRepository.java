package com.mentordesk.session;
import jakarta.persistence.LockModeType;
import java.util.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

public interface SessionRepository extends JpaRepository<MentoringSession,String>{
    List<MentoringSession> findByMentorIdOrStudentIdOrderByStartsAtDesc(String mentorId,String studentId);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from MentoringSession s where s.id = :id")
    Optional<MentoringSession> lockById(@Param("id") String id);
}
