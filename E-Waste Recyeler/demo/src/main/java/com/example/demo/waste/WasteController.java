package com.example.demo.waste;

import java.util.List;

import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.web.PageableDefault;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.demo.common.api.ApiResponse;
import com.example.demo.common.api.PageResponse;
import com.example.demo.scan.ScanRecord;
import com.example.demo.scan.ScanResponse;
import com.example.demo.scan.ScanService;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@RestController
@RequestMapping("/api")
@Validated
@SecurityRequirement(name = "bearerAuth")
public class WasteController {

    private final WasteService wasteService;
    private final ScanService scanService;

    public WasteController(
            WasteService wasteService,
            ScanService scanService) {
        this.wasteService = wasteService;
        this.scanService = scanService;
    }

    @GetMapping("/waste")
    public WasteItem getInstruction(
            @RequestParam
            @NotBlank
            @Size(max = 100) String item) {
        return classifyAndRecord(item);
    }

    @GetMapping("/history")
    public List<ScanRecord> getHistory() {
        return scanService.findAll();
    }

    @GetMapping("/v1/waste")
    public ApiResponse<WasteItem> getInstructionV1(
            @RequestParam
            @NotBlank
            @Size(max = 100) String item) {
        return new ApiResponse<>(classifyAndRecord(item));
    }

    @GetMapping("/v1/history")
    public ApiResponse<PageResponse<ScanResponse>> getHistoryV1(
            @PageableDefault(size = 20) Pageable pageable) {
        PageResponse<ScanResponse> page = PageResponse.from(
                scanService.findPage(PageRequest.of(
                        pageable.getPageNumber(),
                        Math.min(pageable.getPageSize(), 100),
                        pageable.getSort())),
                ScanResponse::from);
        return new ApiResponse<>(page);
    }

    private WasteItem classifyAndRecord(String item) {
        WasteItem response = wasteService.findItem(item);
        if (!"Unknown".equals(response.getName())) {
            scanService.record(response);
        }
        return response;
    }
}
