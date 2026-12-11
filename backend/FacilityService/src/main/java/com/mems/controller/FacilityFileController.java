package com.mems.controller;

import com.mems.service.PhotoStorage;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import java.util.concurrent.TimeUnit;

/** Trả ảnh sự cố theo tên file UUID; không cần đăng nhập nhưng tên không đoán được. */
@RestController
public class FacilityFileController {
    private final PhotoStorage storage;

    public FacilityFileController(PhotoStorage storage) {
        this.storage = storage;
    }

    @GetMapping("/facility-files/{fileName}")
    public ResponseEntity<Resource> photo(@PathVariable String fileName) {
        var path = storage.resolve(fileName);
        return ResponseEntity.ok()
            .contentType(MediaType.parseMediaType(PhotoStorage.contentType(fileName)))
            .cacheControl(CacheControl.maxAge(1, TimeUnit.DAYS).cachePublic())
            .body(new FileSystemResource(path));
    }
}
