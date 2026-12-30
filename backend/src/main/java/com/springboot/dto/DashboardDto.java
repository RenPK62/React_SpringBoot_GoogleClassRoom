package com.springboot.dto;

import java.util.List;

import com.springboot.dto.ClassroomDto.ClassroomCardResponse;

public class DashboardDto {
	public record DashboardResponse(
		    List<ClassroomCardResponse> teaching,
		    List<ClassroomCardResponse> enrolled
		) {}
}
