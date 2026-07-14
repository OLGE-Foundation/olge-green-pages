package org.olge.greenpages.controller;

import org.olge.greenpages.repository.SearchLogRepository;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/search-logs")
@CrossOrigin(origins = "*")
public class SearchLogController {
    private final SearchLogRepository searchLogRepository;

    public SearchLogController(SearchLogRepository searchLogRepository) {
        this.searchLogRepository = searchLogRepository;
    }

    @GetMapping("/top")
    public List<Map<String, Object>> topQueries() {
        return searchLogRepository.topQueries().stream()
                .map(row -> Map.of("query", row[0], "count", row[1]))
                .collect(Collectors.toList());
    }
}