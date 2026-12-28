package com.mems.controller;

import com.mems.dto.CreatedMemberResponse;
import com.mems.dto.MemberRequest;
import com.mems.dto.MemberResponse;
import com.mems.security.RequirePermission;
import com.mems.service.MemberService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/members")
public class PeopleController {
    private final MemberService service;

    public PeopleController(MemberService service) {
        this.service = service;
    }

    public record ProvisionAccountInput(
        @NotBlank(message = "USERNAME_REQUIRED")
        @Size(max = 100, message = "USERNAME_TOO_LONG") String username,
        @NotBlank(message = "EMAIL_REQUIRED")
        @Email(message = "EMAIL_INVALID")
        @Size(max = 255, message = "EMAIL_TOO_LONG") String email
    ) {}

    @GetMapping("/unassigned")
    @RequirePermission("employee.view")
    public List<MemberResponse> unassigned() {
        return service.listUnassigned();
    }

    @PostMapping
    @RequirePermission("employee.create")
    public ResponseEntity<CreatedMemberResponse> createUnassigned(@Valid @RequestBody MemberRequest request) {
        var result = service.createUnassigned(request);
        return ResponseEntity.created(URI.create("/members/" + result.member().userId()))
            .headers(noStore()).body(result);
    }

    @PostMapping("/{userId}/account")
    @RequirePermission("employee.create")
    public ResponseEntity<CreatedMemberResponse> provisionAccount(
            @PathVariable String userId,
            @Valid @RequestBody ProvisionAccountInput input) {
        var result = service.provisionAccount(userId, input.username(), input.email());
        return ResponseEntity.ok().headers(noStore()).body(result);
    }

    private HttpHeaders noStore() {
        HttpHeaders headers = new HttpHeaders();
        headers.setCacheControl("no-store");
        headers.setPragma("no-cache");
        return headers;
    }
}
