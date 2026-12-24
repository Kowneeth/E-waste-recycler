package com.example.demo.scan;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.demo.waste.WasteItem;

@Service
public class ScanService {

    private static final DateTimeFormatter TIMESTAMP_FORMAT =
            DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    private final ScanRepository scanRepository;

    public ScanService(ScanRepository scanRepository) {
        this.scanRepository = scanRepository;
    }

    @Transactional
    public ScanRecord record(WasteItem item) {
        String category = item.getIsHazardous() ? "Hazardous" : "Safe";
        String timestamp = LocalDateTime.now().format(TIMESTAMP_FORMAT);
        return scanRepository.save(
                new ScanRecord(item.getName(), category, timestamp));
    }

    @Transactional(readOnly = true)
    public List<ScanRecord> findAll() {
        return scanRepository.findAll();
    }

    @Transactional(readOnly = true)
    public Page<ScanRecord> findPage(Pageable pageable) {
        return scanRepository.findAll(pageable);
    }
}
