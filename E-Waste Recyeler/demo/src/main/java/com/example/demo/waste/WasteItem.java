package com.example.demo.waste;

import java.util.List;

public class WasteItem {

    private final String name;
    private final boolean isHazardous;
    private final String dangerDetails;
    private final List<String> components;
    private final String recyclingSteps;
    private final String categoryKey;
    private final String safeHandling;
    private final String source;
    private final String reviewStatus;

    public WasteItem(
            String name,
            boolean isHazardous,
            String dangerDetails,
            List<String> components,
            String recyclingSteps,
            String categoryKey,
            String safeHandling,
            String source,
            String reviewStatus) {
        this.name = name;
        this.isHazardous = isHazardous;
        this.dangerDetails = dangerDetails;
        this.components = List.copyOf(components);
        this.recyclingSteps = recyclingSteps;
        this.categoryKey = categoryKey;
        this.safeHandling = safeHandling;
        this.source = source;
        this.reviewStatus = reviewStatus;
    }

    public String getName() {
        return name;
    }

    public boolean getIsHazardous() {
        return isHazardous;
    }

    public String getDangerDetails() {
        return dangerDetails;
    }

    public List<String> getComponents() {
        return components;
    }

    public String getRecyclingSteps() {
        return recyclingSteps;
    }

    public String getCategoryKey() {
        return categoryKey;
    }

    public String getSafeHandling() {
        return safeHandling;
    }

    public String getSource() {
        return source;
    }

    public String getReviewStatus() {
        return reviewStatus;
    }

    public boolean getReviewRequired() {
        return "legacy-unreviewed".equals(reviewStatus);
    }

    public static WasteItem from(WasteCatalogService.WasteCategoryData category) {
        return new WasteItem(
                category.name(),
                category.hazardous(),
                category.dangerDetails(),
                category.components(),
                category.recyclingSteps(),
                category.key(),
                category.safeHandling(),
                category.source(),
                category.reviewStatus());
    }

    public static WasteItem unknown() {
        return new WasteItem(
                "Unknown",
                false,
                "",
                List.of(),
                "",
                "unknown",
                "Do not handle or dismantle an unidentified item. "
                        + "Take it to a certified e-waste facility.",
                "Safe fallback",
                "unknown-safe-fallback");
    }
}
