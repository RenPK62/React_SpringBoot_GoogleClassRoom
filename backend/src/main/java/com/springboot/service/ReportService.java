package com.springboot.service;

import com.springboot.dto.ReportDto;
import com.springboot.repository.ReportRepository;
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
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ReportService {

    private static final Logger log = LoggerFactory.getLogger(ReportService.class);
    private static final String REPORT_PATH = "reports/classroom_report.jrxml";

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

        DateTimeFormatter enrolledFmt = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");
        List<Map<String, Object>> dataRows = rows.stream()
                .map(r -> {
                    Map<String, Object> rowMap = new HashMap<>();
                    rowMap.put("studentName", r.studentName());
                    rowMap.put("studentEmail", r.studentEmail());
                    rowMap.put(
                            "enrolledAt",
                            r.enrolledAt() == null ? null : r.enrolledAt().format(enrolledFmt)
                    );
                    return rowMap;
                })
                .toList();

        try {
            JasperReport report = getCompiledReport();
            JRBeanCollectionDataSource dataSource = new JRBeanCollectionDataSource(dataRows);
            JasperPrint print = JasperFillManager.fillReport(report, params, dataSource);
            return JasperExportManager.exportReportToPdf(print);
        } catch (JRException e) {
            log.error("Failed to generate PDF report for classroomId={}", classroomId, e);
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Failed to generate PDF report: " + rootCauseMessage(e)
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
                ClassPathResource resource = new ClassPathResource(REPORT_PATH);
                if (!resource.exists()) {
                    throw new JRException("Classpath resource not found: " + REPORT_PATH);
                }
                try (InputStream is = resource.getInputStream()) {
                    compiledReport = JasperCompileManager.compileReport(is);
                } catch (Exception e) {
                    log.error("Unable to compile {}", REPORT_PATH, e);
                    throw new JRException(
                            "Unable to load " + REPORT_PATH + ": " + rootCauseMessage(e),
                            e
                    );
                }
            }
            return compiledReport;
        }
    }

    private static String rootCauseMessage(Throwable t) {
        Throwable cur = t;
        while (cur.getCause() != null) {
            cur = cur.getCause();
        }
        return cur.getMessage() != null ? cur.getMessage() : cur.getClass().getSimpleName();
    }
}