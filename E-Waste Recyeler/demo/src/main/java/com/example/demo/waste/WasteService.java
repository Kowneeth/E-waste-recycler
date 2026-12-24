package com.example.demo.waste;

import org.springframework.stereotype.Service;

@Service
public class WasteService {

    private final WasteCatalogService catalogService;

    public WasteService(WasteCatalogService catalogService) {
        this.catalogService = catalogService;
    }

    public WasteItem findItem(String item) {
        return catalogService.findItem(item);
    }
}
