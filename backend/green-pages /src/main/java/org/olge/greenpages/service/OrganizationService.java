package org.olge.greenpages.service;

import org.olge.greenpages.model.Category;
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
    private final NotificationService notificationService;

    public OrganizationService(OrganizationRepository organizationRepository,
                               CategoryRepository categoryRepository,
                               SdgRepository sdgRepository,
                               SearchLogRepository searchLogRepository,
                               NotificationService notificationService){
        this.organizationRepository = organizationRepository;
        this.categoryRepository = categoryRepository;
        this.sdgRepository = sdgRepository;
        this.searchLogRepository = searchLogRepository;
        this.notificationService = notificationService;
    }

    public List<Organization> getApprovedOrganizations(){
        return organizationRepository.findByStatus("approved");
    }

    public Long findDuplicateByWebsite(String website) {
        if (website == null || website.isBlank()) return null;
        return organizationRepository.findByWebsiteIgnoreCase(website)
                .map(Organization::getId)
                .orElse(null);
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

        if (organization.getCustomCategory() != null && !organization.getCustomCategory().isBlank()) {
            Category custom = new Category();
            custom.setName(organization.getCustomCategory().trim());
            custom.setParentCategory("Other");
            saved.getCategories().add(categoryRepository.save(custom));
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

        Organization submitted = organizationRepository.save(saved);
        notificationService.notifyNewSubmission(submitted);
        return submitted;
    }

    public List<Organization> getPendingOrganizations(){
        return organizationRepository.findByStatus("pending");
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
        org.setPhone(updated.getPhone());
        org.setUpdatedAt(LocalDateTime.now());
        return organizationRepository.save(org);
    }
}
