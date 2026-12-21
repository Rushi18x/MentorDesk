package com.mentordesk.session;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface CodeRepository extends JpaRepository<CodeUpdate,Long>{
    List<CodeUpdate> findBySessionIdOrderByIdAsc(String sessionId);
}
