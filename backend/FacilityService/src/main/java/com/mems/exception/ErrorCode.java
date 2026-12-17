package com.mems.exception;

import org.springframework.http.HttpStatus;

public enum ErrorCode {
    INVALID_KEY(4001, HttpStatus.BAD_REQUEST, "Invalid validation key"),
    VALIDATION_ERROR(4002, HttpStatus.BAD_REQUEST, "Invalid request"),
    UNAUTHENTICATED(4003, HttpStatus.UNAUTHORIZED, "Valid Bearer token required"),
    FORBIDDEN(4004, HttpStatus.FORBIDDEN, "Access denied"),
    UNCATEGORIZED_EXCEPTION(4005, HttpStatus.INTERNAL_SERVER_ERROR, "Đã xảy ra lỗi hệ thống"),
    PASSWORD_CHANGE_REQUIRED(4006, HttpStatus.FORBIDDEN, "Change your temporary password first"),
    CONFLICT(4007, HttpStatus.CONFLICT, "Duplicate data or referenced record"),
    MODULE_NOT_ENABLED(4101, HttpStatus.BAD_REQUEST, "Module is not enabled for organization"),
    IDENTITY_UNAVAILABLE(4102, HttpStatus.SERVICE_UNAVAILABLE, "Identity service is unavailable"),
    ROOM_NOT_FOUND(4103, HttpStatus.NOT_FOUND, "Room not found"),
    ROOM_IN_USE(4104, HttpStatus.CONFLICT, "Room still has active equipment"),
    EQUIPMENT_NOT_FOUND(4105, HttpStatus.NOT_FOUND, "Equipment not found"),
    ISSUE_NOT_FOUND(4106, HttpStatus.NOT_FOUND, "Facility issue not found"),
    ISSUE_ALREADY_RESOLVED(4107, HttpStatus.CONFLICT, "Facility issue is already resolved"),
    INVALID_ROOM_TYPE(4108, HttpStatus.BAD_REQUEST, "Invalid room type"),
    FACILITY_HEAD_REQUIRED(4109, HttpStatus.FORBIDDEN, "Only the facility head can perform this action"),
    SERIAL_REQUIRED(4110, HttpStatus.BAD_REQUEST, "Serial number is required for computers"),
    SERIAL_DUPLICATE(4111, HttpStatus.CONFLICT, "Serial number already exists in this organization"),
    COMPONENT_NOT_FOUND(4112, HttpStatus.NOT_FOUND, "Computer component not found"),
    COMPONENT_NOT_IN_STOCK(4113, HttpStatus.CONFLICT, "Component is not available in stock"),
    STOCK_ITEM_NOT_FOUND(4114, HttpStatus.NOT_FOUND, "Stock item not found"),
    STOCK_ITEM_CODE_DUPLICATE(4115, HttpStatus.CONFLICT, "Stock item code already exists"),
    COMPUTER_NOT_FOUND(4116, HttpStatus.NOT_FOUND, "Computer not found"),
    QUANTITY_INVALID(4117, HttpStatus.BAD_REQUEST, "Quantity must be greater than zero"),
    PEOPLE_UNAVAILABLE(4118, HttpStatus.SERVICE_UNAVAILABLE, "People service is unavailable"),
    REPAIR_NOT_FOUND(4119, HttpStatus.NOT_FOUND, "Repair record not found"),
    INVALID_INCIDENT_STATUS(4120, HttpStatus.CONFLICT, "Incident status does not allow this operation"),
    NOT_ASSIGNED_REPAIRER(4121, HttpStatus.FORBIDDEN, "Only the assigned repairer can perform this action"),
    INVALID_REPAIRER(4122, HttpStatus.BAD_REQUEST, "Selected user is not an eligible repairer"),
    COMPONENT_NOT_ISSUED_FOR_REPAIR(4123, HttpStatus.CONFLICT, "Component was not issued for this repair"),
    INSUFFICIENT_STOCK(4124, HttpStatus.CONFLICT, "Insufficient stock quantity"),
    STOCK_ISSUE_REQUEST_NOT_FOUND(4125, HttpStatus.NOT_FOUND, "Stock issue request not found"),
    INVALID_STOCK_REQUEST_STATUS(4126, HttpStatus.CONFLICT, "Stock issue request is no longer pending"),
    REPAIR_COST_NOT_FOUND(4127, HttpStatus.NOT_FOUND, "Repair cost not found"),
    INVALID_COST_STATUS(4128, HttpStatus.CONFLICT, "Repair cost is no longer pending"),
    SELF_APPROVAL_NOT_ALLOWED(4129, HttpStatus.FORBIDDEN, "Cannot approve or reject your own declared cost"),
    SCHEDULE_UNAVAILABLE(4130, HttpStatus.SERVICE_UNAVAILABLE, "Schedule service is unavailable");

    private final int code;
    private final HttpStatus status;
    private final String message;

    ErrorCode(int code, HttpStatus status, String message) {
        this.code = code;
        this.status = status;
        this.message = message;
    }

    public int getCode() {
        return code;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getMessage() {
        return message;
    }

    public static ErrorCode fromKey(String key) {
        if (key == null) {
            return null;
        }
        try {
            return ErrorCode.valueOf(key);
        } catch (IllegalArgumentException e) {
            return null;
        }
    }
}
