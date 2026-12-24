package com.example.demo.scan;

public record ScanResponse(
        Long id,
        String itemName,
        String category,
        String timestamp
) {

    public static ScanResponse from(ScanRecord record) {
        return new ScanResponse(
                record.getId(),
                record.getItemName(),
                record.getCategory(),
                record.getTimestamp());
    }
}
