package com.springboot.service;

import java.io.InputStream;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import net.sf.jasperreports.engine.JRException;
import net.sf.jasperreports.engine.JasperCompileManager;
import net.sf.jasperreports.engine.JasperExportManager;
import net.sf.jasperreports.engine.JasperFillManager;
import net.sf.jasperreports.engine.JasperPrint;
import net.sf.jasperreports.engine.JasperReport;
import net.sf.jasperreports.engine.data.JRBeanCollectionDataSource;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.springboot.dto.ReportDto;
import com.springboot.repository.ReportRepository;

@Service
public class ReportService {

    private final ReportRepository reportRepository;
    private volatile JasperReport compiledReport;

    public ReportService(ReportRepository reportRepository) {
        this.reportRepository = reportRepository;
    }

    public byte[] generateRosterPdf(Long classroomId, Long requesterId) {
        List<ReportDto> rows = reportRepository.fetchRosterReport(classroomId, requesterId);
        if (rows.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Classroom not found");
        }

        ReportDto header = rows.getFirst();
        Map<String, Object> params = new HashMap<>();
        params.put("CLASSROOM_NAME", header.classroomName());
        params.put("CLASS_CODE", header.classCode());
        params.put("TEACHER_NAME", header.teacherName());
        params.put("SECTION", header.section() == null ? "-" : header.section());
        params.put("TOTAL_ENROLLED", header.totalEnrolled());
        params.put(
                "GENERATED_AT",
                LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm"))
        );

        try {
            JasperReport report = getCompiledReport();
            JRBeanCollectionDataSource dataSource = new JRBeanCollectionDataSource(rows);
            JasperPrint print = JasperFillManager.fillReport(report, params, dataSource);
            return JasperExportManager.exportReportToPdf(print);
        } catch (JRException e) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Failed to generate PDF report"
            );
        }
    }

    private JasperReport getCompiledReport() throws JRException {
        JasperReport existing = compiledReport;
        if (existing != null) {
            return existing;
        }
        synchronized (this) {
            if (compiledReport == null) {
                try (InputStream is = new ClassPathResource("reports/classroom_report.jrxml").getInputStream()) {
                    compiledReport = JasperCompileManager.compileReport(is);
                } catch (Exception e) {
                    throw new JRException("Unable to load reports/classroom_report.jrxml", e);
                }
            }
            return compiledReport;
        }
    }
}