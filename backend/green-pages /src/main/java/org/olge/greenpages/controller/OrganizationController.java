package org.olge.greenpages.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.olge.greenpages.model.Organization;
import org.olge.greenpages.service.OrganizationService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/organizations")
@CrossOrigin(origins = "*")
public class OrganizationController {
    private final OrganizationService organizationService;
    private final ObjectMapper objectMapper;

    public OrganizationController(OrganizationService organizationService, ObjectMapper objectMapper){
        this.organizationService = organizationService;
        this.objectMapper = objectMapper;
    }

    @GetMapping
    public List<Organization> getApproved(){
        return organizationService.getApprovedOrganizations();
    }

    @PostMapping
    public ResponseEntity<?> submit(@RequestBody Map<String, Object> payload) {
        Object trap = payload.get("website_confirm");

        if (trap != null && !trap.toString().isBlank()) {
            return ResponseEntity.ok(new Organization());
        }

        payload.remove("website_confirm");
        Organization organization = objectMapper.convertValue(payload, Organization.class);

        Long existingId = organizationService.findDuplicateByWebsite(organization.getWebsite());
        if (existingId != null) {
            return ResponseEntity.status(409).body(Map.of("existingId", existingId));
        }

        Organization saved = organizationService.submitOrganization(organization);
        return ResponseEntity.ok(saved);
    }

    @GetMapping("/pending")
    public List<Organization> getPending() {
        return organizationService.getPendingOrganizations();
    }

    @PutMapping("/{id}/approve")
    public ResponseEntity<Organization> approve(@PathVariable Long id){
        return ResponseEntity.ok(organizationService.approveOrganization(id));
    }

    @PutMapping("{id}/reject")
    public ResponseEntity<Organization> reject(@PathVariable Long id){
        return ResponseEntity.ok(organizationService.rejectOrganization(id));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        organizationService.deleteOrganization(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/search")
    public List<Organization> search(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String country,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String organizationType,
            @RequestParam(required = false) String offeringType,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) Long sdgId) {
        return organizationService.search(q, country, city, organizationType, offeringType, categoryId, sdgId);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Organization> update(@PathVariable Long id, @RequestBody Organization organization) {
        return ResponseEntity.ok(organizationService.updateOrganization(id, organization));
    }
}
