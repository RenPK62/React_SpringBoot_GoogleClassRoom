package com.springboot.dto;

import java.sql.Timestamp;
import java.time.LocalDateTime;

public record ReportDto(
        Long classroomId,
        String classroomName,
        String section,
        String subject,
        String room,
        String classCode,
        String teacherName,
        String teacherEmail,
        Long totalEnrolled,
        Long studentId,
        String studentName,
        String studentEmail,
        LocalDateTime enrolledAt
) {
    public static ReportDto fromSql(
            Long classroomId,
            String classroomName,
            String section,
            String subject,
            String room,
            String classCode,
            String teacherName,
            String teacherEmail,
            Number totalEnrolled,
            Long studentId,
            String studentName,
            String studentEmail,
            Timestamp enrolledAt
    ) {
        return new ReportDto(
                classroomId,
                classroomName,
                section,
                subject,
                room,
                classCode,
                teacherName,
                teacherEmail,
                totalEnrolled == null ? 0L : totalEnrolled.longValue(),
                studentId,
                studentName,
                studentEmail,
                enrolledAt == null ? null : enrolledAt.toLocalDateTime()
        );
    }
}