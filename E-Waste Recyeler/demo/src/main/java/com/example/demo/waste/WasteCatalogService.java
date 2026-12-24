package com.example.demo.waste;

import java.io.IOException;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;

import jakarta.annotation.PostConstruct;
import tools.jackson.databind.json.JsonMapper;

@Service
public class WasteCatalogService {

    private final JsonMapper jsonMapper;
    private final Resource catalogResource;
    private final Map<String, WasteCategoryData> aliases = new HashMap<>();

    public WasteCatalogService(
            JsonMapper jsonMapper,
            @Value("classpath:waste/catalog.json") Resource catalogResource) {
        this.jsonMapper = jsonMapper;
        this.catalogResource = catalogResource;
    }

    @PostConstruct
    void loadCatalog() {
        WasteCatalogFile catalog;
        try {
            catalog = jsonMapper.readValue(
                    catalogResource.getInputStream(),
                    WasteCatalogFile.class);
        } catch (IOException exception) {
            throw new IllegalStateException(
                    "Unable to load waste catalog.",
                    exception);
        }
        validate(catalog);

        for (WasteCategoryData category : catalog.categories()) {
            for (String alias : category.aliases()) {
                String normalizedAlias = normalize(alias);
                if (aliases.put(normalizedAlias, category) != null) {
                    throw new IllegalStateException(
                            "Duplicate waste label alias: " + normalizedAlias);
                }
            }
        }
    }

    public WasteItem findItem(String label) {
        String normalizedLabel = normalize(label);
        WasteCategoryData category = aliases.entrySet().stream()
                .filter(entry -> normalizedLabel.contains(entry.getKey()))
                .map(Map.Entry::getValue)
                .findFirst()
                .orElse(null);
        if (category == null) {
            return WasteItem.unknown();
        }
        return WasteItem.from(category);
    }

    private void validate(WasteCatalogFile catalog) {
        if (catalog == null
                || catalog.catalogVersion() == null
                || catalog.categories() == null
                || catalog.categories().isEmpty()) {
            throw new IllegalStateException(
                    "Waste catalog is missing a version or categories.");
        }

        Set<String> keys = new HashSet<>();
        for (WasteCategoryData category : catalog.categories()) {
            if (category.key() == null
                    || category.key().isBlank()
                    || category.name() == null
                    || category.name().isBlank()
                    || category.dangerDetails() == null
                    || category.components() == null
                    || category.safeHandling() == null
                    || category.safeHandling().isBlank()
                    || category.recyclingSteps() == null
                    || category.recyclingSteps().isBlank()
                    || category.source() == null
                    || category.source().isBlank()
                    || category.reviewStatus() == null
                    || category.reviewStatus().isBlank()
                    || category.aliases() == null
                    || category.aliases().isEmpty()) {
                throw new IllegalStateException(
                        "Waste catalog category has missing required fields.");
            }
            if (!keys.add(category.key())) {
                throw new IllegalStateException(
                        "Duplicate waste category key: " + category.key());
            }
        }
    }

    private String normalize(String value) {
        return value.trim().toLowerCase(Locale.ROOT);
    }

    record WasteCatalogFile(
            String catalogVersion,
            List<WasteCategoryData> categories) {
    }

    record WasteCategoryData(
            String key,
            String name,
            boolean hazardous,
            String dangerDetails,
            List<String> components,
            String safeHandling,
            String recyclingSteps,
            String source,
            String reviewStatus,
            List<String> aliases) {
    }
}
