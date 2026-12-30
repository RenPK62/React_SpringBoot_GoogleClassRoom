package com.springboot.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import com.springboot.dto.ClassroomDto.ClassroomCardResponse;
import com.springboot.dto.ClassroomDto.CreateClassroomRequest;
import com.springboot.dto.ClassroomDto.JoinClassroomRequest;
import com.springboot.dto.DashboardDto.DashboardResponse;
import com.springboot.entity.ClassroomEntity;
import com.springboot.entity.EnrollmentEntity;
import com.springboot.entity.UserEntity;
import com.springboot.repository.ClassroomRepository;
import com.springboot.repository.EnrollmentRepository;
import com.springboot.repository.UserRepository;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.util.List;

@RestController
@RequestMapping("/api/classrooms")
@RequiredArgsConstructor
public class ClassroomController {

	private final ClassroomRepository classroomRepo;
	private final EnrollmentRepository enrollmentRepo;
	private final UserRepository userRepo;

	private static final String CODE_CHARS = "abcdefghijklmnopqrstuvwxyz0123456789";
	private static final SecureRandom SECURE_RANDOM = new SecureRandom();

	@GetMapping("/dashboard")
	@Transactional(readOnly = true)
	public ResponseEntity<DashboardResponse> getDashboard(Authentication auth) {
		UserEntity currentUser = getCurrentUser(auth);

		List<ClassroomCardResponse> teaching = classroomRepo.findByTeacherId(currentUser.getId()).stream()
				.map(c -> mapToCard(c, "TEACHING")).toList();

		List<ClassroomCardResponse> enrolled = enrollmentRepo.findByUserId(currentUser.getId()).stream()
				.map(e -> mapToCard(e.getClassroom(), "ENROLLED")).toList();

		return ResponseEntity.ok(new DashboardResponse(teaching, enrolled));
	}

	@PostMapping
	public ResponseEntity<ClassroomCardResponse> createClassroom(@Valid @RequestBody CreateClassroomRequest req,
			Authentication auth) {
		UserEntity teacher = getCurrentUser(auth);

		ClassroomEntity classroom = new ClassroomEntity();
		classroom.setName(req.name().trim());
		classroom.setSection(req.section());
		classroom.setSubject(req.subject());
		classroom.setRoom(req.room());
		classroom.setClassCode(generateUniqueCode());
		classroom.setTeacher(teacher);

		ClassroomEntity saved = classroomRepo.save(classroom);
		return ResponseEntity.status(HttpStatus.CREATED).body(mapToCard(saved, "TEACHING"));
	}

	@PostMapping("/join")
	@Transactional
	public ResponseEntity<ClassroomCardResponse> joinClassroom(
	        @Valid @RequestBody JoinClassroomRequest req,
	        Authentication auth) {
	    UserEntity student = getCurrentUser(auth);
	    String code = req.classCode().trim().toLowerCase();

	    ClassroomEntity classroom = classroomRepo.findByClassCode(code)
	            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Class code not found"));

	    if (classroom.getTeacher().getId().equals(student.getId())) {
	        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You already teach this class");
	    }
	    if (enrollmentRepo.existsByUserIdAndClassroomId(student.getId(), classroom.getId())) {
	        throw new ResponseStatusException(HttpStatus.CONFLICT, "Already enrolled in this class");
	    }

	    EnrollmentEntity enrollment = new EnrollmentEntity();
	    enrollment.setUser(student);
	    enrollment.setClassroom(classroom);
	    enrollmentRepo.save(enrollment);

	    return ResponseEntity.ok(mapToCard(classroom, "ENROLLED"));
	}

	private UserEntity getCurrentUser(Authentication auth) {
		if (auth == null || auth.getName() == null) {
			throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Unauthorized");
		}
		return userRepo.findByEmail(auth.getName())
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
	}

	private String generateUniqueCode() {
		String code;
		do {
			StringBuilder sb = new StringBuilder(7);
			for (int i = 0; i < 7; i++) {
				sb.append(CODE_CHARS.charAt(SECURE_RANDOM.nextInt(CODE_CHARS.length())));
			}
			code = sb.toString();
		} while (classroomRepo.existsByClassCode(code));
		return code;
	}

	private ClassroomCardResponse mapToCard(ClassroomEntity c, String role) {
		return new ClassroomCardResponse(c.getId(), c.getName(), c.getSection(), c.getSubject(), c.getRoom(),
				c.getClassCode(), c.getTeacher().getName(), role);
	}
}