package com.mems.dto;

import java.util.List;

public record PageResponse<T>(List<T> content, int page, int size, long total) {
    public PageResponse {
        content = content == null ? List.of() : content;
    }
}
