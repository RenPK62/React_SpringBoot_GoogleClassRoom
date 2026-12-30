package com.springboot.dto;

import jakarta.validation.constraints.NotBlank;

public class ClassroomDto {
	public record CreateClassroomRequest(@NotBlank String name, String section, String subject, String room) {
	}

	public record JoinClassroomRequest(@NotBlank String classCode) {
	}

	public record ClassroomCardResponse(Long id, String name, String section, String subject, String room,
			String classCode, String teacherName, String role // "TEACHING" or "ENROLLED"
	) {
	}
}
