package com.springboot.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.springboot.entity.ClassroomEntity;

public interface ClassroomRepository extends JpaRepository<ClassroomEntity, Long> {
    List<ClassroomEntity> findByTeacherId(Long teacherId);
    Optional<ClassroomEntity> findByClassCode(String classCode);
    boolean existsByClassCode(String classCode);
}