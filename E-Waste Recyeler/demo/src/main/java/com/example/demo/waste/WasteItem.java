package com.example.demo.waste;

import java.util.List;

public class WasteItem {

    private final String name;
    private final boolean isHazardous;
    private final String dangerDetails;
    private final List<String> components;
    private final String recyclingSteps;

    public WasteItem(
            String name,
            boolean isHazardous,
            String dangerDetails,
            List<String> components,
            String recyclingSteps) {
        this.name = name;
        this.isHazardous = isHazardous;
        this.dangerDetails = dangerDetails;
        this.components = List.copyOf(components);
        this.recyclingSteps = recyclingSteps;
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
}
