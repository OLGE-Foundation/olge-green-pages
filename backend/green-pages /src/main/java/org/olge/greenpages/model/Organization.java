package org.olge.greenpages.model;

import jakarta.persistence.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.JoinTable;
import jakarta.persistence.JoinColumn;

@Entity
@Table(name="organizations")
public class Organization {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable=false)
    private String name;
    private String description;

    @Column(nullable = false)
    private String email;
    private String website;

    @Column(nullable = false)
    private String country;
    private String city;
    private String organizationType;
    private String offeringType;
    private String logoUrl;
    private String linkedin;
    private String contactPerson;
    private String socialMedia;
    private String phone;

    @ManyToMany
    @JoinTable(
            name = "organization_categories",
            joinColumns = @JoinColumn(name = "organization_id"),
            inverseJoinColumns = @JoinColumn(name = "category_id")
    )
    private List<Category> categories = new ArrayList<>();

    @ManyToMany
    @JoinTable(
            name = "organization_sdgs",
            joinColumns = @JoinColumn(name = "organization_id"),
            inverseJoinColumns = @JoinColumn(name = "sdg_id")
    )
    private List<Sdg> sdgs = new ArrayList<>();

    // Не сохраняются в БД — просто "мостик" чтобы Jackson принял categoryId/sdgIds из JSON тела запроса
    @Transient
    private Long categoryId;

    @Transient
    private List<Long> additionalCategoryIds = new ArrayList<>();

    @Transient
    private List<Long> sdgIds = new ArrayList<>();

    @Transient
    private String customCategory;

    private String categoryName;
    private Double latitude;
    private Double longitude;

    @Column(columnDefinition = "varchar(20) default 'pending'")
    private String status;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public Long getId(){
        return id;
    }
    public void setId(Long id){
        this.id=id;
    }
    public String getName(){return name;}
    public void setName(String name){this.name=name;}
    public String getEmail(){return email;}
    public List<Category> getCategories() { return categories; }
    public void setCategories(List<Category> categories) { this.categories = categories; }

    public List<Sdg> getSdgs() { return sdgs; }
    public void setSdgs(List<Sdg> sdgs) { this.sdgs = sdgs; }

    public Long getCategoryId() { return categoryId; }
    public void setCategoryId(Long categoryId) { this.categoryId = categoryId; }

    public List<Long> getSdgIds() { return sdgIds; }
    public void setSdgIds(List<Long> sdgIds) { this.sdgIds = sdgIds; }

    public String getDescription() {
        return description;
    }
    public String getCategoryName() { return categoryName; }
    public void setCategoryName(String categoryName) { this.categoryName = categoryName; }
    public String getWebsite() {
        return website;
    }
    public String getSocialMedia() { return socialMedia; }
    public void setSocialMedia(String socialMedia) { this.socialMedia = socialMedia; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getContactPerson() { return contactPerson; }
    public void setContactPerson(String contactPerson) { this.contactPerson = contactPerson; }
    public String getCountry() {
        return country;
    }
    public Double getLatitude() { return latitude; }
    public void setLatitude(Double latitude) { this.latitude = latitude; }
    public Double getLongitude() { return longitude; }
    public void setLongitude(Double longitude) { this.longitude = longitude; }
    public String getCity() {
        return city;
    }

    public String getOrganizationType() {
        return organizationType;
    }

    public String getOfferingType() {
        return offeringType;
    }

    public String getLogoUrl() {
        return logoUrl;
    }

    public String getStatus() {
        return status;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public String getLinkedin() {
        return linkedin;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public void setLogoUrl(String logoUrl) {
        this.logoUrl = logoUrl;
    }

    public void setOfferingType(String offeringType) {
        this.offeringType = offeringType;
    }

    public void setCountry(String country) {
        this.country = country;
    }

    public void setWebsite(String website) {
        this.website = website;
    }

    public void setCity(String city) {
        this.city = city;
    }

    public void setOrganizationType(String organizationType) {
        this.organizationType = organizationType;
    }

    public void setLinkedin(String linkedin) {
        this.linkedin = linkedin;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }

    public void setStatus(String status) {
        this.status = status;
    }
    public List<Long> getAdditionalCategoryIds() { return additionalCategoryIds; }
    public void setAdditionalCategoryIds(List<Long> additionalCategoryIds) { this.additionalCategoryIds = additionalCategoryIds; }
    public String getCustomCategory() { return customCategory; }
    public void setCustomCategory(String customCategory) { this.customCategory = customCategory; }

}
