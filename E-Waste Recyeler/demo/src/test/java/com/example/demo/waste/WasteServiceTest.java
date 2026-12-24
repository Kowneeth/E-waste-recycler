package com.example.demo.waste;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest
@ActiveProfiles("test")
class WasteServiceTest {

    @Autowired
    private WasteService wasteService;

    @BeforeEach
    void verifyCatalogMetadata() {
        assertTrue(wasteService.findItem("mobile").getReviewRequired());
        assertEquals(
                "legacy-unreviewed",
                wasteService.findItem("mobile").getReviewStatus());
    }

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
        assertEquals(
                "Monitor (LCD/LED/CRT)",
                wasteService.findItem("screen").getName());
        assertEquals(
                "Printer (Inkjet/Laser)",
                wasteService.findItem("laser").getName());
    }

    @Test
    void marksHazardousAndUnknownItemsSafely() {
        assertTrue(wasteService.findItem("phone").getIsHazardous());
        assertFalse(wasteService.findItem("keyboard").getIsHazardous());

        WasteItem unknown = wasteService.findItem("not-an-ewaste-item");
        assertEquals("Unknown", unknown.getName());
        assertTrue(unknown.getComponents().isEmpty());
        assertFalse(unknown.getReviewRequired());
        assertTrue(unknown.getSafeHandling().contains("certified e-waste"));
    }
}
