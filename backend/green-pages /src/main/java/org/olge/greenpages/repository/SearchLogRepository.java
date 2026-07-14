package org.olge.greenpages.repository;

import org.olge.greenpages.model.SearchLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SearchLogRepository extends JpaRepository<SearchLog, Long> {
    @Query(value = """
        SELECT query, COUNT(*) as cnt
        FROM search_logs
        GROUP BY query
        ORDER BY cnt DESC
        LIMIT 20
        """, nativeQuery = true)
    List<Object[]> topQueries();
}