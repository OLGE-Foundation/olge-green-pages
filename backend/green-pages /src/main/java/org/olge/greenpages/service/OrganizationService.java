package org.olge.greenpages.service;

import org.olge.greenpages.model.Organization;
import org.olge.greenpages.model.SearchLog;
import org.olge.greenpages.repository.OrganizationRepository;
import org.olge.greenpages.repository.CategoryRepository;
import org.olge.greenpages.repository.SdgRepository;
import org.olge.greenpages.repository.SearchLogRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class OrganizationService {
    private final OrganizationRepository organizationRepository;
    private final CategoryRepository categoryRepository;
    private final SdgRepository sdgRepository;
    private final SearchLogRepository searchLogRepository;

    public OrganizationService(OrganizationRepository organizationRepository,
                               CategoryRepository categoryRepository,
                               SdgRepository sdgRepository,
                               SearchLogRepository searchLogRepository){
        this.organizationRepository = organizationRepository;
        this.categoryRepository = categoryRepository;
        this.sdgRepository = sdgRepository;
        this.searchLogRepository = searchLogRepository;
    }

    public List<Organization> getApprovedOrganizations(){
        return organizationRepository.findAll().stream().filter(org -> "approved".equals(org.getStatus()) ).toList();
    }

    public Organization submitOrganization(Organization organization){
        organization.setStatus("pending");
        organization.setUpdatedAt(LocalDateTime.now());
        organization.setCreatedAt(LocalDateTime.now());

        Organization saved = organizationRepository.save(organization);

        if (organization.getCategoryId() != null) {
            categoryRepository.findById(organization.getCategoryId())
                    .ifPresent(cat -> saved.getCategories().add(cat));
        }

        if (organization.getAdditionalCategoryIds() != null && !organization.getAdditionalCategoryIds().isEmpty()) {
            organization.getAdditionalCategoryIds().forEach(catId ->
                    categoryRepository.findById(catId).ifPresent(cat -> {
                        if (!saved.getCategories().contains(cat)) {
                            saved.getCategories().add(cat);
                        }
                    })
            );
        }

        if (organization.getSdgIds() != null && !organization.getSdgIds().isEmpty()) {
            organization.getSdgIds().forEach(sdgId ->
                    sdgRepository.findById(sdgId).ifPresent(sdg -> saved.getSdgs().add(sdg))
            );
        }

        return organizationRepository.save(saved);
    }

    public List<Organization> getPendingOrganizations(){
        return organizationRepository.findAll().stream().filter(org -> "pending".equals(org.getStatus())).toList();
    }
    public Organization approveOrganization(Long id){
        Organization org=organizationRepository.findById(id).orElseThrow(() -> new RuntimeException("Organization not found"));
        org.setStatus("approved");
        org.setUpdatedAt(LocalDateTime.now());
        return organizationRepository.save(org);
    }
    public Organization rejectOrganization(Long id){
        Organization org=organizationRepository.findById(id).orElseThrow(() -> new RuntimeException("Organization not found"));
        org.setStatus("rejected");
        org.setUpdatedAt(LocalDateTime.now());
        return organizationRepository.save(org);
    }
    public void deleteOrganization(Long id){
        organizationRepository.deleteById(id);
    }

    public List<Organization> search(String q, String country, String city, String organizationType,
                                     String offeringType, Long categoryId, Long sdgId) {
        String query = (q == null || q.isBlank()) ? null : q;

        if (query != null) {
            SearchLog log = new SearchLog();
            log.setQuery(query);
            log.setCreatedAt(LocalDateTime.now());
            searchLogRepository.save(log);
        }

        return organizationRepository.search(
                query,
                country == null || country.isBlank() ? null : country,
                city == null || city.isBlank() ? null : city,
                organizationType == null || organizationType.isBlank() ? null : organizationType,
                offeringType == null || offeringType.isBlank() ? null : offeringType,
                categoryId,
                sdgId
        );
    }

    public Organization updateOrganization(Long id, Organization updated) {
        Organization org = organizationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Organization not found"));
        org.setName(updated.getName());
        org.setEmail(updated.getEmail());
        org.setCountry(updated.getCountry());
        org.setCity(updated.getCity());
        org.setDescription(updated.getDescription());
        org.setUpdatedAt(LocalDateTime.now());
        return organizationRepository.save(org);
    }
}