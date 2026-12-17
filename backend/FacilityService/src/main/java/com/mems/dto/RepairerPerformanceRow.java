package com.mems.dto;

public record RepairerPerformanceRow(String userId, String fullName, long assignedCount,
                                     long inProgressCount, long completedCount,
                                     long unrepairableCount, Double avgResolveMinutes) {}
