package com.example.demo.waste;

import java.util.List;
import java.util.Locale;

import org.springframework.stereotype.Service;

@Service
public class WasteService {

    public WasteItem findItem(String item) {
        String search = item.toLowerCase(Locale.ROOT);

        if (search.contains("mobile") || search.contains("phone")) {
            return new WasteItem(
                    "Mobile Phone",
                    true,
                    "FIRE RISK: Lithium Battery",
                    List.of(
                            "Lithium-Ion Battery",
                            "Glass Screen",
                            "PCB (Gold/Copper)",
                            "Plastic Case"),
                    "1. BACKUP DATA & FACTORY RESET.\n"
                            + "2. DO NOT CRUSH.\n"
                            + "3. Take to e-waste center.");
        }
        if (search.contains("mouse")) {
            return new WasteItem(
                    "Computer Mouse",
                    false,
                    "Battery Leak Risk",
                    List.of(
                            "ABS Plastic Shell",
                            "Rubber Wheel",
                            "Circuit Board",
                            "Copper Wire"),
                    "1. REMOVE BATTERIES.\n"
                            + "2. Cut USB tail.\n"
                            + "3. Recycle plastic body.");
        }
        if (search.contains("keyboard")) {
            return new WasteItem(
                    "Keyboard",
                    false,
                    "Safe to Recycle",
                    List.of(
                            "Plastic Keycaps",
                            "Metal Backplate",
                            "Membrane Sheet",
                            "USB Cable"),
                    "1. Clean crumbs.\n"
                            + "2. Separate plastic keys.\n"
                            + "3. Bundle cable.");
        }
        if (search.contains("monitor")
                || search.contains("screen")
                || search.contains("display")) {
            return new WasteItem(
                    "Monitor (LCD/LED/CRT)",
                    true,
                    "TOXIC: Mercury, Lead & Arsenic",
                    List.of(
                            "Hard Plastic (ABS)",
                            "Glass / Liquid Crystals",
                            "Mercury/LED Backlighting",
                            "Circuit Boards (Lead Solder)"),
                    "1. DO NOT dismantle or break glass.\n"
                            + "2. Secure the power cable.\n"
                            + "3. Take directly to certified drop-off.");
        }
        if (search.contains("printer")
                || search.contains("inkjet")
                || search.contains("laser")) {
            return new WasteItem(
                    "Printer (Inkjet/Laser)",
                    true,
                    "HAZARD: Toner VOCs & Chemical Ink",
                    List.of(
                            "Outer Casing (Fire-retardant plastic)",
                            "Steel Shafts & Copper Motors",
                            "Circuit Boards",
                            "Toner/Ink Cartridges"),
                    "1. Remove all ink/toner cartridges.\n"
                            + "2. Seal cartridges in a plastic bag.\n"
                            + "3. Recycle empty hardware shell.");
        }
        return new WasteItem("Unknown", false, "", List.of(), "");
    }
}
