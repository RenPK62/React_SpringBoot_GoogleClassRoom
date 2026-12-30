package com.springboot.repository;


import java.sql.CallableStatement;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.util.ArrayList;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.web.server.ResponseStatusException;

import com.springboot.dto.ReportDto;

@Repository
public class ReportRepository {

    private final JdbcTemplate jdbcTemplate;

    public ReportRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<ReportDto> fetchRosterReport(Long classroomId, Long requesterId) {
        try {
            return jdbcTemplate.execute((Connection con) -> {
                try (CallableStatement cs = con.prepareCall("{CALL sp_classroom_roster_report(?, ?)}")) {
                    cs.setLong(1, classroomId);
                    cs.setLong(2, requesterId);

                    boolean hasResultSet = cs.execute();
                    List<ReportDto> rows = new ArrayList<>();

                    if (hasResultSet) {
                        try (ResultSet rs = cs.getResultSet()) {
                            while (rs.next()) {
                                Long studentIdObj = rs.getObject("student_id", Long.class);
                                Timestamp ts = rs.getTimestamp("enrolled_at");
                                rows.add(ReportDto.fromSql(
                                        rs.getLong("classroom_id"),
                                        rs.getString("classroom_name"),
                                        rs.getString("section"),
                                        rs.getString("subject"),
                                        rs.getString("room"),
                                        rs.getString("class_code"),
                                        rs.getString("teacher_name"),
                                        rs.getString("teacher_email"),
                                        rs.getObject("total_enrolled", Number.class),
                                        studentIdObj,
                                        rs.getString("student_name"),
                                        rs.getString("student_email"),
                                        ts
                                ));
                            }
                        }
                    }
                    return rows;
                }
            });
        } catch (Exception ex) {
            Throwable cause = ex;
            while (cause != null) {
                if (cause instanceof SQLException sqlEx && "45000".equals(sqlEx.getSQLState())) {
                    throw new ResponseStatusException(HttpStatus.FORBIDDEN, sqlEx.getMessage());
                }
                cause = cause.getCause();
            }
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Failed to execute classroom roster report procedure"
            );
        }
    }
}