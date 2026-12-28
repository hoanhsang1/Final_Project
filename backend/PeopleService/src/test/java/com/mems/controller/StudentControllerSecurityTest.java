package com.mems.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.mems.config.CorsConfig;
import com.mems.dto.StudentAccountResponse;
import com.mems.dto.StudentClassResponse;
import com.mems.dto.StudentRequest;
import com.mems.dto.StudentResponse;
import com.mems.dto.StudentUpdateRequest;
import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import com.mems.security.Actor;
import com.mems.security.SecurityConfig;
import com.mems.service.StudentService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = StudentController.class)
@Import({SecurityConfig.class, CorsConfig.class})
class StudentControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private StudentService service;

    @MockBean
    private Actor actor;

    private StudentResponse sampleStudent(String id, String code, String name) {
        return new StudentResponse(
            id, "org-1", code, name, LocalDate.of(2006, 5, 10),
            "sv01@demo.mems.edu.vn", "0901000111", "active",
            "cls-1", "DM-CNTT-K1", "CNTT K1", "owner-1",
            Instant.now(), Instant.now(), "sv01@demo.mems.edu.vn", Instant.now()
        );
    }

    @Test
    @DisplayName("STUDENT đọc hồ sơ cá nhân GET /students/me với student.self_view -> 200 OK")
    void studentCanReadOwnProfile() throws Exception {
        when(service.getSelf()).thenReturn(sampleStudent("stu-a", "TEST-STU-A", "Nguyễn Sinh Viên A"));

        mockMvc.perform(get("/students/me")
                .with(jwt().jwt(j -> j.subject("stu-a").claim("roles", List.of("STUDENT")))
                    .authorities(
                        new SimpleGrantedAuthority("ROLE_STUDENT"),
                        new SimpleGrantedAuthority("student.self_view"),
                        new SimpleGrantedAuthority("class.self_view"),
                        new SimpleGrantedAuthority("schedule.self_view")
                    )))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.id").value("stu-a"))
            .andExpect(jsonPath("$.studentCode").value("TEST-STU-A"));
    }

    @Test
    @DisplayName("STUDENT đọc danh sách lớp đang học GET /students/me/classes -> 200 OK")
    void studentCanReadOwnClasses() throws Exception {
        when(service.myClasses()).thenReturn(List.of(
            new StudentClassResponse(
                "cls-1", "DM-CNTT-K1", "Công nghệ thông tin K1", "2026-2027",
                LocalDate.of(2026, 12, 28), LocalDate.of(2027, 5, 30),
                "DANG_DIEN_RA", "NONE", "Nguyễn Văn An", "Lập trình cơ bản"
            )
        ));

        mockMvc.perform(get("/students/me/classes")
                .with(jwt().jwt(j -> j.subject("stu-a").claim("roles", List.of("STUDENT")))
                    .authorities(
                        new SimpleGrantedAuthority("ROLE_STUDENT"),
                        new SimpleGrantedAuthority("student.self_view")
                    )))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].classCode").value("DM-CNTT-K1"));
    }

    @Test
    @DisplayName("IDOR: STUDENT A đọc hồ sơ STUDENT B qua GET /students/{studentB} -> 403 FORBIDDEN")
    void studentCannotReadOtherStudentById() throws Exception {
        mockMvc.perform(get("/students/stu-b")
                .with(jwt().jwt(j -> j.subject("stu-a").claim("roles", List.of("STUDENT")))
                    .authorities(
                        new SimpleGrantedAuthority("ROLE_STUDENT"),
                        new SimpleGrantedAuthority("student.self_view"),
                        new SimpleGrantedAuthority("class.self_view"),
                        new SimpleGrantedAuthority("schedule.self_view")
                    )))
            .andExpect(status().isForbidden())
            .andExpect(jsonPath("$.code").value("FORBIDDEN"));

        verify(service, never()).get("stu-b");
    }

    @Test
    @DisplayName("IDOR: STUDENT A đọc toàn bộ danh sách GET /students -> 403 FORBIDDEN")
    void studentCannotListAllStudents() throws Exception {
        mockMvc.perform(get("/students")
                .with(jwt().authorities(
                    new SimpleGrantedAuthority("ROLE_STUDENT"),
                    new SimpleGrantedAuthority("student.self_view")
                )))
            .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("IDOR: STUDENT A sửa hồ sơ STUDENT B qua PUT /students/{studentB} -> 403 FORBIDDEN")
    void studentCannotUpdateOtherStudent() throws Exception {
        StudentUpdateRequest req = new StudentUpdateRequest(
            "Sửa Trái Phép", LocalDate.of(2006, 1, 1), "hack@demo.local", "0909999999", "active"
        );

        mockMvc.perform(put("/students/stu-b")
                .with(jwt().jwt(j -> j.subject("stu-a"))
                    .authorities(
                        new SimpleGrantedAuthority("ROLE_STUDENT"),
                        new SimpleGrantedAuthority("student.self_view")
                    ))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(req)))
            .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("RBAC: STUDENT tự tạo hồ sơ mới hoặc xóa sinh viên -> 403 FORBIDDEN")
    void studentCannotCreateOrDeleteStudent() throws Exception {
        StudentRequest createReq = new StudentRequest(
            "TEST-STU-HACK", "Tự Tạo", null, "hack@demo.local", null, "active"
        );

        mockMvc.perform(post("/students")
                .with(jwt().authorities(
                    new SimpleGrantedAuthority("ROLE_STUDENT"),
                    new SimpleGrantedAuthority("student.self_view")
                ))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(createReq)))
            .andExpect(status().isForbidden());

        mockMvc.perform(delete("/students/stu-b")
                .with(jwt().authorities(
                    new SimpleGrantedAuthority("ROLE_STUDENT"),
                    new SimpleGrantedAuthority("student.self_view")
                )))
            .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Cấp tài khoản SV trả Cache-Control: no-store hoặc bị chặn 409 khi vượt License maxUsers")
    void createStudentAccountEnforcesNoStoreAndQuota() throws Exception {
        when(service.createAccount("stu-1"))
            .thenReturn(new StudentAccountResponse("stu-1", "sv1@demo.local", "TempPass123456"));

        mockMvc.perform(post("/students/stu-1/account")
                .with(jwt().authorities(new SimpleGrantedAuthority("student.create_account"))))
            .andExpect(status().isCreated())
            .andExpect(header().string("Cache-Control", "no-store"))
            .andExpect(jsonPath("$.username").value("sv1@demo.local"));

        when(service.createAccount("stu-over-quota"))
            .thenThrow(new AppException(ErrorCode.CONFLICT, "Maximum licensed user limit reached (100/100)"));

        mockMvc.perform(post("/students/stu-over-quota/account")
                .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_OWNER"))))
            .andExpect(status().isConflict());
    }
}
