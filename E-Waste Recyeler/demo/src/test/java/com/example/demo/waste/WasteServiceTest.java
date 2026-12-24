package com.example.demo.waste;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class WasteServiceTest {

    private final WasteService wasteService = new WasteService();

    @Test
    void preservesSupportedClassifications() {
        assertEquals("Mobile Phone", wasteService.findItem("mobile").getName());
        assertEquals("Computer Mouse", wasteService.findItem("mouse").getName());
        assertEquals("Keyboard", wasteService.findItem("keyboard").getName());
        assertEquals(
                "Monitor (LCD/LED/CRT)",
                wasteService.findItem("monitor").getName());
        assertEquals(
                "Printer (Inkjet/Laser)",
                wasteService.findItem("printer").getName());
    }

    @Test
    void marksHazardousAndUnknownItemsSafely() {
        assertTrue(wasteService.findItem("phone").getIsHazardous());
        assertFalse(wasteService.findItem("keyboard").getIsHazardous());

        WasteItem unknown = wasteService.findItem("not-an-ewaste-item");
        assertEquals("Unknown", unknown.getName());
        assertTrue(unknown.getComponents().isEmpty());
    }
}
