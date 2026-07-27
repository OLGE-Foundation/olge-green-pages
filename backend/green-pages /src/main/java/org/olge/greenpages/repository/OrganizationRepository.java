package org.olge.greenpages.repository;

import org.olge.greenpages.model.Organization;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface OrganizationRepository extends JpaRepository<Organization,Long> {

    List<Organization> findByStatus(String status);
    Optional<Organization> findByWebsiteIgnoreCase(String website);

    @Query(value = """
    SELECT DISTINCT o.* FROM organizations o
    LEFT JOIN organization_categories oc ON oc.organization_id = o.id
    LEFT JOIN categories c ON c.id = oc.category_id
    LEFT JOIN organization_sdgs os ON os.organization_id = o.id
    LEFT JOIN sdgs s ON s.id = os.sdg_id
    WHERE o.status = 'approved'
    AND (:q IS NULL OR
        LOWER(o.name) LIKE LOWER(CONCAT('%', :q, '%')) OR
        LOWER(o.description) LIKE LOWER(CONCAT('%', :q, '%')) OR
        LOWER(c.name) LIKE LOWER(CONCAT('%', :q, '%')) OR
        LOWER(s.name) LIKE LOWER(CONCAT('%', :q, '%')) OR
        LOWER(o.country) LIKE LOWER(CONCAT('%', :q, '%')) OR
        LOWER(o.city) LIKE LOWER(CONCAT('%', :q, '%')))
    AND (:country IS NULL OR LOWER(o.country) = LOWER(:country))
    AND (:city IS NULL OR LOWER(o.city) = LOWER(:city))
    AND (:organizationType IS NULL OR LOWER(o.organization_type) = LOWER(:organizationType))
    AND (:offeringType IS NULL OR LOWER(o.offering_type) = LOWER(:offeringType))
    AND (:categoryId IS NULL OR oc.category_id = :categoryId)
    AND (:sdgId IS NULL OR os.sdg_id = :sdgId)
    """, nativeQuery = true)
    List<Organization> search(
            @Param("q") String q,
            @Param("country") String country,
            @Param("city") String city,
            @Param("organizationType") String organizationType,
            @Param("offeringType") String offeringType,
            @Param("categoryId") Long categoryId,
            @Param("sdgId") Long sdgId
    );
}
