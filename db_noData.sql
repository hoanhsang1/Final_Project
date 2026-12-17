-- MySQL dump 10.13  Distrib 8.0.46, for Win64 (x86_64)
--
-- Host: localhost    Database: mems_people_db
-- ------------------------------------------------------
-- Server version	8.0.41

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `account_compensation`
--

DROP TABLE IF EXISTS `account_compensation`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `account_compensation` (
  `user_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(3) NOT NULL,
  `attempts` int NOT NULL DEFAULT '0',
  PRIMARY KEY (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `account_compensation`
--

LOCK TABLES `account_compensation` WRITE;
/*!40000 ALTER TABLE `account_compensation` DISABLE KEYS */;
/*!40000 ALTER TABLE `account_compensation` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `assignment`
--

DROP TABLE IF EXISTS `assignment`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `assignment` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `position_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `scope_type` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `department_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `effective_from` datetime(3) NOT NULL,
  `effective_to` datetime(3) DEFAULT NULL,
  `status` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `assigned_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(3) NOT NULL,
  `reason` varchar(1000) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `revoked_at` datetime(3) DEFAULT NULL,
  `revoked_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `revoked_reason` varchar(1000) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_assignment_user` (`org_id`,`user_id`,`status`),
  KEY `idx_assignment_position` (`org_id`,`position_id`,`status`),
  KEY `idx_assignment_user_org_status` (`user_id`,`org_id`,`status`),
  KEY `fk_assignment_position` (`position_id`),
  CONSTRAINT `fk_assignment_position` FOREIGN KEY (`position_id`) REFERENCES `position` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_assignment_scope` CHECK ((`scope_type` in (_utf8mb4'ORGANIZATION',_utf8mb4'DEPARTMENT'))),
  CONSTRAINT `chk_assignment_status` CHECK ((`status` in (_utf8mb4'ACTIVE',_utf8mb4'REVOKED',_utf8mb4'EXPIRED')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `assignment`
--

LOCK TABLES `assignment` WRITE;
/*!40000 ALTER TABLE `assignment` DISABLE KEYS */;
/*!40000 ALTER TABLE `assignment` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `class_close_event`
--

DROP TABLE IF EXISTS `class_close_event`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `class_close_event` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `class_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `action` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `requested_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `acted_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `reason` varchar(1000) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `actor_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_class_close_event_class` (`class_id`,`created_at`),
  CONSTRAINT `fk_class_close_event_class` FOREIGN KEY (`class_id`) REFERENCES `school_class` (`id`) ON DELETE CASCADE,
  CONSTRAINT `chk_class_close_event_action` CHECK ((`action` in (_utf8mb4'REQUESTED',_utf8mb4'APPROVED',_utf8mb4'REJECTED',_utf8mb4'REOPENED',_utf8mb4'CANCEL_REQUESTED',_utf8mb4'CANCEL_APPROVED',_utf8mb4'CANCEL_REJECTED')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `class_close_event`
--

LOCK TABLES `class_close_event` WRITE;
/*!40000 ALTER TABLE `class_close_event` DISABLE KEYS */;
/*!40000 ALTER TABLE `class_close_event` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `class_status_log`
--

DROP TABLE IF EXISTS `class_status_log`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `class_status_log` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `class_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `from_status` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `to_status` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `reason` varchar(1000) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `changed_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `changed_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `idx_class_status_log_class` (`class_id`,`changed_at`),
  CONSTRAINT `fk_class_status_log_class` FOREIGN KEY (`class_id`) REFERENCES `school_class` (`id`) ON DELETE CASCADE,
  CONSTRAINT `chk_class_status_log_from` CHECK (((`from_status` is null) or (`from_status` in (_utf8mb4'CHUA_BAT_DAU',_utf8mb4'DANG_DIEN_RA',_utf8mb4'DA_KET_THUC',_utf8mb4'DA_HUY')))),
  CONSTRAINT `chk_class_status_log_to` CHECK ((`to_status` in (_utf8mb4'CHUA_BAT_DAU',_utf8mb4'DANG_DIEN_RA',_utf8mb4'DA_KET_THUC',_utf8mb4'DA_HUY')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `class_status_log`
--

LOCK TABLES `class_status_log` WRITE;
/*!40000 ALTER TABLE `class_status_log` DISABLE KEYS */;
/*!40000 ALTER TABLE `class_status_log` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `class_student`
--

DROP TABLE IF EXISTS `class_student`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `class_student` (
  `class_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `student_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `enrolled_at` datetime(3) NOT NULL,
  PRIMARY KEY (`class_id`,`student_id`),
  UNIQUE KEY `uq_class_student_student` (`student_id`),
  KEY `idx_class_student_org` (`org_id`),
  CONSTRAINT `class_student_ibfk_1` FOREIGN KEY (`student_id`) REFERENCES `student` (`id`) ON DELETE CASCADE,
  CONSTRAINT `class_student_ibfk_2` FOREIGN KEY (`class_id`) REFERENCES `school_class` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `class_student`
--

LOCK TABLES `class_student` WRITE;
/*!40000 ALTER TABLE `class_student` DISABLE KEYS */;
/*!40000 ALTER TABLE `class_student` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `class_subject`
--

DROP TABLE IF EXISTS `class_subject`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `class_subject` (
  `class_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `subject_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `source` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'MANUAL',
  `curriculum_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `required_sessions` int DEFAULT NULL,
  `planned_sessions` int DEFAULT NULL,
  `session_minutes` int DEFAULT NULL,
  `teacher_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_primary` tinyint(1) NOT NULL DEFAULT '0',
  `status` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PLANNED',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) DEFAULT NULL,
  `sessions_per_week` int DEFAULT NULL,
  `stage_no` int NOT NULL DEFAULT '1',
  PRIMARY KEY (`class_id`,`subject_id`),
  KEY `idx_class_subj_teacher` (`teacher_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `class_subject`
--

LOCK TABLES `class_subject` WRITE;
/*!40000 ALTER TABLE `class_subject` DISABLE KEYS */;
/*!40000 ALTER TABLE `class_subject` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `curriculum`
--

DROP TABLE IF EXISTS `curriculum`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `curriculum` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `code` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(1000) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `grade_level` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `major_code` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `version` int NOT NULL DEFAULT '0',
  `created_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `updated_at` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_curriculum_org_code` (`org_id`,`code`),
  KEY `idx_curriculum_org` (`org_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `curriculum`
--

LOCK TABLES `curriculum` WRITE;
/*!40000 ALTER TABLE `curriculum` DISABLE KEYS */;
/*!40000 ALTER TABLE `curriculum` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `curriculum_subject`
--

DROP TABLE IF EXISTS `curriculum_subject`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `curriculum_subject` (
  `curriculum_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `subject_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `sequence_no` int NOT NULL,
  `required_sessions` int NOT NULL,
  `session_minutes` int NOT NULL,
  `theory_hours` double DEFAULT NULL,
  `practice_hours` double DEFAULT NULL,
  `is_required` tinyint(1) NOT NULL DEFAULT '1',
  `notes` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `sessions_per_week` int DEFAULT NULL,
  PRIMARY KEY (`curriculum_id`,`subject_id`),
  KEY `idx_curr_subj_sub` (`subject_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `curriculum_subject`
--

LOCK TABLES `curriculum_subject` WRITE;
/*!40000 ALTER TABLE `curriculum_subject` DISABLE KEYS */;
/*!40000 ALTER TABLE `curriculum_subject` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `curriculum_subject_prerequisite`
--

DROP TABLE IF EXISTS `curriculum_subject_prerequisite`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `curriculum_subject_prerequisite` (
  `curriculum_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `subject_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `prerequisite_subject_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`curriculum_id`,`subject_id`,`prerequisite_subject_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `curriculum_subject_prerequisite`
--

LOCK TABLES `curriculum_subject_prerequisite` WRITE;
/*!40000 ALTER TABLE `curriculum_subject_prerequisite` DISABLE KEYS */;
/*!40000 ALTER TABLE `curriculum_subject_prerequisite` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `delegation`
--

DROP TABLE IF EXISTS `delegation`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `delegation` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `delegator_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `delegate_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `scope` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ORGANIZATION',
  `effective_from` datetime(3) NOT NULL,
  `effective_to` datetime(3) DEFAULT NULL,
  `status` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `reason` varchar(1000) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(3) NOT NULL,
  `updated_at` datetime(3) DEFAULT NULL,
  `revoked_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `revoked_at` datetime(3) DEFAULT NULL,
  `revoked_reason` varchar(1000) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_delegation_delegate` (`org_id`,`delegate_id`,`status`),
  KEY `idx_delegation_org_status` (`org_id`,`status`),
  KEY `idx_delegation_delegator` (`org_id`,`delegator_id`,`status`),
  CONSTRAINT `chk_delegation_scope` CHECK ((`scope` = _utf8mb4'ORGANIZATION')),
  CONSTRAINT `chk_delegation_status` CHECK ((`status` in (_utf8mb4'ACTIVE',_utf8mb4'REVOKED'))),
  CONSTRAINT `chk_delegation_window` CHECK (((`effective_to` is null) or (`effective_to` > `effective_from`)))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `delegation`
--

LOCK TABLES `delegation` WRITE;
/*!40000 ALTER TABLE `delegation` DISABLE KEYS */;
/*!40000 ALTER TABLE `delegation` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `delegation_permission`
--

DROP TABLE IF EXISTS `delegation_permission`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `delegation_permission` (
  `delegation_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `permission_code` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`delegation_id`,`permission_code`),
  CONSTRAINT `fk_delegation_permission` FOREIGN KEY (`delegation_id`) REFERENCES `delegation` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `delegation_permission`
--

LOCK TABLES `delegation_permission` WRITE;
/*!40000 ALTER TABLE `delegation_permission` DISABLE KEYS */;
/*!40000 ALTER TABLE `delegation_permission` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `department`
--

DROP TABLE IF EXISTS `department`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `department` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(1000) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_department_org_name` (`org_id`,`name`),
  UNIQUE KEY `uq_department_id_org` (`id`,`org_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `department`
--

LOCK TABLES `department` WRITE;
/*!40000 ALTER TABLE `department` DISABLE KEYS */;
/*!40000 ALTER TABLE `department` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `department_member`
--

DROP TABLE IF EXISTS `department_member`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `department_member` (
  `user_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `department_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `role` enum('OWNER','MANAGER','STAFF') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `appointed_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `appointed_at` datetime(3) NOT NULL,
  `username` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `resigned_at` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `uq_member_user_org` (`user_id`,`org_id`),
  KEY `department_id` (`department_id`,`org_id`),
  KEY `idx_member_org_status` (`org_id`,`status`),
  CONSTRAINT `department_member_ibfk_1` FOREIGN KEY (`department_id`, `org_id`) REFERENCES `department` (`id`, `org_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_member_status` CHECK ((`status` in (_utf8mb4'ACTIVE',_utf8mb4'RESIGNED')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `department_member`
--

LOCK TABLES `department_member` WRITE;
/*!40000 ALTER TABLE `department_member` DISABLE KEYS */;
/*!40000 ALTER TABLE `department_member` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `department_module`
--

DROP TABLE IF EXISTS `department_module`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `department_module` (
  `department_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `module_code` varchar(60) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`department_id`,`module_code`),
  KEY `idx_department_module_org` (`org_id`),
  KEY `department_id` (`department_id`,`org_id`),
  CONSTRAINT `department_module_ibfk_1` FOREIGN KEY (`department_id`, `org_id`) REFERENCES `department` (`id`, `org_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `department_module`
--

LOCK TABLES `department_module` WRITE;
/*!40000 ALTER TABLE `department_module` DISABLE KEYS */;
/*!40000 ALTER TABLE `department_module` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `member_position`
--

DROP TABLE IF EXISTS `member_position`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `member_position` (
  `user_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `position_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`user_id`,`position_id`),
  KEY `user_id` (`user_id`,`org_id`),
  KEY `position_id` (`position_id`,`org_id`),
  CONSTRAINT `member_position_ibfk_1` FOREIGN KEY (`user_id`, `org_id`) REFERENCES `department_member` (`user_id`, `org_id`) ON DELETE CASCADE,
  CONSTRAINT `member_position_ibfk_2` FOREIGN KEY (`position_id`, `org_id`) REFERENCES `position` (`id`, `org_id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `member_position`
--

LOCK TABLES `member_position` WRITE;
/*!40000 ALTER TABLE `member_position` DISABLE KEYS */;
/*!40000 ALTER TABLE `member_position` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `notification`
--

DROP TABLE IF EXISTS `notification`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notification` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `type` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `body` varchar(1000) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `entity_type` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `entity_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `read_at` datetime(3) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_notification_user` (`org_id`,`user_id`,`created_at`),
  KEY `idx_notification_unread` (`org_id`,`user_id`,`read_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notification`
--

LOCK TABLES `notification` WRITE;
/*!40000 ALTER TABLE `notification` DISABLE KEYS */;
/*!40000 ALTER TABLE `notification` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `outbox_event`
--

DROP TABLE IF EXISTS `outbox_event`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `outbox_event` (
  `event_id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `aggregate_type` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `aggregate_id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `aggregate_version` bigint DEFAULT NULL,
  `event_type` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `event_version` int NOT NULL DEFAULT '1',
  `organization_id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `correlation_id` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `payload` json NOT NULL,
  `attempts` int NOT NULL DEFAULT '0',
  `status` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `last_error` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `locked_until` datetime(3) DEFAULT NULL,
  `next_attempt_at` datetime(3) DEFAULT NULL,
  `published_at` datetime(3) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `id` bigint NOT NULL AUTO_INCREMENT,
  PRIMARY KEY (`event_id`),
  UNIQUE KEY `id` (`id`),
  KEY `idx_outbox_status_attempt` (`status`,`next_attempt_at`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `outbox_event`
--

LOCK TABLES `outbox_event` WRITE;
/*!40000 ALTER TABLE `outbox_event` DISABLE KEYS */;
/*!40000 ALTER TABLE `outbox_event` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `people_audit_log`
--

DROP TABLE IF EXISTS `people_audit_log`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `people_audit_log` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `actor_user_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `action` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `target_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `details` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_people_audit_org_time` (`org_id`,`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `people_audit_log`
--

LOCK TABLES `people_audit_log` WRITE;
/*!40000 ALTER TABLE `people_audit_log` DISABLE KEYS */;
/*!40000 ALTER TABLE `people_audit_log` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `position`
--

DROP TABLE IF EXISTS `position`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `position` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `system_code` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `description` varchar(1000) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(3) NOT NULL,
  `profile_type` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'GENERAL',
  `scope` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'DEPARTMENT',
  `department_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `deleted_at` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_position_org_name` (`org_id`,`name`),
  UNIQUE KEY `uq_position_id_org` (`id`,`org_id`),
  KEY `idx_position_org_scope` (`org_id`,`scope`,`deleted_at`),
  CONSTRAINT `chk_position_profile_type` CHECK ((`profile_type` in (_utf8mb4'GENERAL',_utf8mb4'TEACHER'))),
  CONSTRAINT `chk_position_scope` CHECK ((`scope` in (_utf8mb4'ORGANIZATION',_utf8mb4'DEPARTMENT')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `position`
--

LOCK TABLES `position` WRITE;
/*!40000 ALTER TABLE `position` DISABLE KEYS */;
INSERT INTO `position` VALUES ('1844ee52-81f4-422b-9f77-2e0e76828932','eed510cb-3f2c-4b2d-94ac-44110af48d9e','Trưởng phòng ban','DEPT_HEAD','Phê duyệt đóng lớp và điều phối cơ sở vật chất trong phòng ban','2026-12-17 09:09:59.769','GENERAL','DEPARTMENT',NULL,NULL),('5c908180-74cc-45e0-b012-0b15224d9a1d','eed510cb-3f2c-4b2d-94ac-44110af48d9e','Nhân sự phòng ban',NULL,'Quản lý nhân sự trong phòng ban','2026-12-17 09:09:59.791','GENERAL','DEPARTMENT',NULL,NULL),('65c97874-0eb7-4aed-8b3f-dd7fb53eb6c5','eed510cb-3f2c-4b2d-94ac-44110af48d9e','Giáo vụ',NULL,'Quản lý lớp học và sinh viên','2026-12-17 09:09:59.720','GENERAL','ORGANIZATION',NULL,NULL),('7869682b-3eac-4db3-ba4e-c293b61b45db','eed510cb-3f2c-4b2d-94ac-44110af48d9e','Giáo viên',NULL,'Giáo viên giảng dạy','2026-12-17 09:09:59.760','TEACHER','DEPARTMENT',NULL,NULL),('78d3551c-cf7a-498c-9b4b-e1524db8e1c0','eed510cb-3f2c-4b2d-94ac-44110af48d9e','Nhân viên cơ sở vật chất',NULL,'Quản lý cơ sở vật chất','2026-12-17 09:09:59.819','GENERAL','DEPARTMENT',NULL,NULL),('94e69328-9c6d-4ccc-abf0-47685cec6c87','eed510cb-3f2c-4b2d-94ac-44110af48d9e','Quản trị viên tổ chức',NULL,'Quản trị toàn bộ tổ chức','2026-12-17 09:09:59.566','GENERAL','ORGANIZATION',NULL,NULL),('e96dfdfe-5927-4f84-8d62-6975dc968e0f','eed510cb-3f2c-4b2d-94ac-44110af48d9e','Nhân viên',NULL,'Nhân viên chung','2026-12-17 09:09:59.841','GENERAL','DEPARTMENT',NULL,NULL);
/*!40000 ALTER TABLE `position` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `position_bundle`
--

DROP TABLE IF EXISTS `position_bundle`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `position_bundle` (
  `position_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `bundle_code` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`position_id`,`bundle_code`),
  CONSTRAINT `fk_position_bundle_position` FOREIGN KEY (`position_id`) REFERENCES `position` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `position_bundle`
--

LOCK TABLES `position_bundle` WRITE;
/*!40000 ALTER TABLE `position_bundle` DISABLE KEYS */;
INSERT INTO `position_bundle` VALUES ('5c908180-74cc-45e0-b012-0b15224d9a1d','HR_MANAGEMENT'),('65c97874-0eb7-4aed-8b3f-dd7fb53eb6c5','ACADEMIC_MANAGEMENT'),('65c97874-0eb7-4aed-8b3f-dd7fb53eb6c5','SCHEDULE_MANAGEMENT'),('78d3551c-cf7a-498c-9b4b-e1524db8e1c0','FACILITY_MANAGEMENT'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','ACADEMIC_MANAGEMENT'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','FACILITY_MANAGEMENT'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','HR_MANAGEMENT'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','SCHEDULE_MANAGEMENT');
/*!40000 ALTER TABLE `position_bundle` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `position_permission`
--

DROP TABLE IF EXISTS `position_permission`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `position_permission` (
  `position_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `permission_code` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`position_id`,`permission_code`),
  CONSTRAINT `position_permission_ibfk_1` FOREIGN KEY (`position_id`) REFERENCES `position` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `position_permission`
--

LOCK TABLES `position_permission` WRITE;
/*!40000 ALTER TABLE `position_permission` DISABLE KEYS */;
INSERT INTO `position_permission` VALUES ('1844ee52-81f4-422b-9f77-2e0e76828932','class.approve_close'),('1844ee52-81f4-422b-9f77-2e0e76828932','class.reopen'),('1844ee52-81f4-422b-9f77-2e0e76828932','class.self_view'),('1844ee52-81f4-422b-9f77-2e0e76828932','class.view'),('1844ee52-81f4-422b-9f77-2e0e76828932','department.view'),('1844ee52-81f4-422b-9f77-2e0e76828932','employee.view'),('1844ee52-81f4-422b-9f77-2e0e76828932','facility.repair.approve_cost'),('1844ee52-81f4-422b-9f77-2e0e76828932','facility.repair.assign'),('1844ee52-81f4-422b-9f77-2e0e76828932','facility.repair.settings'),('1844ee52-81f4-422b-9f77-2e0e76828932','facility.stock.manage'),('1844ee52-81f4-422b-9f77-2e0e76828932','schedule.self_view'),('1844ee52-81f4-422b-9f77-2e0e76828932','schedule.view'),('5c908180-74cc-45e0-b012-0b15224d9a1d','class.self_view'),('5c908180-74cc-45e0-b012-0b15224d9a1d','class.view'),('5c908180-74cc-45e0-b012-0b15224d9a1d','department.view'),('5c908180-74cc-45e0-b012-0b15224d9a1d','employee.assign_position'),('5c908180-74cc-45e0-b012-0b15224d9a1d','employee.create'),('5c908180-74cc-45e0-b012-0b15224d9a1d','employee.delete'),('5c908180-74cc-45e0-b012-0b15224d9a1d','employee.edit'),('5c908180-74cc-45e0-b012-0b15224d9a1d','employee.reset_password'),('5c908180-74cc-45e0-b012-0b15224d9a1d','employee.view'),('5c908180-74cc-45e0-b012-0b15224d9a1d','position.manage'),('5c908180-74cc-45e0-b012-0b15224d9a1d','position.view'),('5c908180-74cc-45e0-b012-0b15224d9a1d','schedule.self_view'),('5c908180-74cc-45e0-b012-0b15224d9a1d','schedule.view'),('5c908180-74cc-45e0-b012-0b15224d9a1d','teacher.change_status'),('65c97874-0eb7-4aed-8b3f-dd7fb53eb6c5','class.assign_teacher'),('65c97874-0eb7-4aed-8b3f-dd7fb53eb6c5','class.cancel'),('65c97874-0eb7-4aed-8b3f-dd7fb53eb6c5','class.create'),('65c97874-0eb7-4aed-8b3f-dd7fb53eb6c5','class.edit'),('65c97874-0eb7-4aed-8b3f-dd7fb53eb6c5','class.request_close'),('65c97874-0eb7-4aed-8b3f-dd7fb53eb6c5','class.view'),('65c97874-0eb7-4aed-8b3f-dd7fb53eb6c5','curriculum.manage'),('65c97874-0eb7-4aed-8b3f-dd7fb53eb6c5','curriculum.view'),('65c97874-0eb7-4aed-8b3f-dd7fb53eb6c5','schedule.create'),('65c97874-0eb7-4aed-8b3f-dd7fb53eb6c5','schedule.view'),('65c97874-0eb7-4aed-8b3f-dd7fb53eb6c5','student.create'),('65c97874-0eb7-4aed-8b3f-dd7fb53eb6c5','student.delete'),('65c97874-0eb7-4aed-8b3f-dd7fb53eb6c5','student.edit'),('65c97874-0eb7-4aed-8b3f-dd7fb53eb6c5','student.view'),('65c97874-0eb7-4aed-8b3f-dd7fb53eb6c5','subject.manage'),('65c97874-0eb7-4aed-8b3f-dd7fb53eb6c5','subject.view'),('7869682b-3eac-4db3-ba4e-c293b61b45db','class.self_view'),('7869682b-3eac-4db3-ba4e-c293b61b45db','schedule.self_view'),('78d3551c-cf7a-498c-9b4b-e1524db8e1c0','facility.equipment.create'),('78d3551c-cf7a-498c-9b4b-e1524db8e1c0','facility.equipment.delete'),('78d3551c-cf7a-498c-9b4b-e1524db8e1c0','facility.equipment.update'),('78d3551c-cf7a-498c-9b4b-e1524db8e1c0','facility.equipment.view'),('78d3551c-cf7a-498c-9b4b-e1524db8e1c0','facility.issue.report'),('78d3551c-cf7a-498c-9b4b-e1524db8e1c0','facility.issue.resolve'),('78d3551c-cf7a-498c-9b4b-e1524db8e1c0','facility.manage'),('78d3551c-cf7a-498c-9b4b-e1524db8e1c0','facility.room.create'),('78d3551c-cf7a-498c-9b4b-e1524db8e1c0','facility.room.delete'),('78d3551c-cf7a-498c-9b4b-e1524db8e1c0','facility.room.update'),('78d3551c-cf7a-498c-9b4b-e1524db8e1c0','facility.room.view'),('78d3551c-cf7a-498c-9b4b-e1524db8e1c0','facility.view'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','class.assign_teacher'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','class.cancel'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','class.create'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','class.delete'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','class.edit'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','class.reopen'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','class.request_close'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','class.teacher.reassign'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','class.view'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','curriculum.manage'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','curriculum.view'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','department.manage'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','department.view'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','employee.approve_resignation'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','employee.approve_transfer'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','employee.assign_position'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','employee.create'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','employee.delete'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','employee.edit'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','employee.reset_password'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','employee.resign'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','employee.transfer'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','employee.view'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','employee.view_detail'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','facility.equipment.create'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','facility.equipment.delete'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','facility.equipment.update'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','facility.equipment.view'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','facility.issue.report'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','facility.issue.resolve'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','facility.manage'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','facility.repair.approve_cost'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','facility.repair.assign'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','facility.repair.settings'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','facility.room.create'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','facility.room.delete'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','facility.room.update'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','facility.room.view'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','facility.stock.manage'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','facility.view'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','position.manage'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','position.view'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','schedule.cancel_session'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','schedule.create'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','schedule.delete'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','schedule.edit'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','schedule.update'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','schedule.view'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','student.create'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','student.create_account'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','student.delete'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','student.edit'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','student.view'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','subject.manage'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','subject.view'),('94e69328-9c6d-4ccc-abf0-47685cec6c87','teacher.change_status');
/*!40000 ALTER TABLE `position_permission` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `position_seed`
--

DROP TABLE IF EXISTS `position_seed`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `position_seed` (
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `seeded_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`org_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `position_seed`
--

LOCK TABLES `position_seed` WRITE;
/*!40000 ALTER TABLE `position_seed` DISABLE KEYS */;
INSERT INTO `position_seed` VALUES ('eed510cb-3f2c-4b2d-94ac-44110af48d9e','2026-12-17 09:09:59.557');
/*!40000 ALTER TABLE `position_seed` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `resignation_request`
--

DROP TABLE IF EXISTS `resignation_request`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `resignation_request` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `department_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `reason` varchar(1000) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `requested_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `requested_at` datetime(3) NOT NULL,
  `decided_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `decided_at` datetime(3) DEFAULT NULL,
  `decision_note` varchar(1000) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_resignation_org_dept_status` (`org_id`,`department_id`,`status`),
  KEY `idx_resignation_user` (`org_id`,`user_id`,`status`),
  KEY `idx_resignation_user_status` (`org_id`,`user_id`,`status`),
  CONSTRAINT `chk_resignation_status` CHECK ((`status` in (_utf8mb4'PENDING',_utf8mb4'APPROVED',_utf8mb4'REJECTED',_utf8mb4'CANCELLED')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `resignation_request`
--

LOCK TABLES `resignation_request` WRITE;
/*!40000 ALTER TABLE `resignation_request` DISABLE KEYS */;
/*!40000 ALTER TABLE `resignation_request` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `school_class`
--

DROP TABLE IF EXISTS `school_class`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `school_class` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `class_code` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `academic_year` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'CHUA_BAT_DAU',
  `created_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(3) NOT NULL,
  `updated_at` datetime(3) DEFAULT NULL,
  `deleted_at` datetime(3) DEFAULT NULL,
  `teacher_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `start_date` date DEFAULT NULL,
  `end_date` date DEFAULT NULL,
  `subject_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `version` bigint NOT NULL DEFAULT '0',
  `close_state` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'NONE',
  `cancel_state` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'NONE',
  `cancel_request_reason` varchar(1000) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `cancel_requested_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `close_requested_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `needs_reassignment` tinyint(1) NOT NULL DEFAULT '0',
  `reassignment_reason` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `curriculum_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_school_class_org_code` (`org_id`,`class_code`),
  KEY `idx_school_class_org_deleted` (`org_id`,`deleted_at`),
  KEY `idx_school_class_teacher` (`teacher_id`),
  KEY `idx_school_class_subject` (`subject_id`),
  KEY `idx_school_class_org_status` (`org_id`,`status`),
  KEY `fk_school_class_teacher` (`teacher_id`,`org_id`),
  KEY `fk_school_class_subject` (`subject_id`,`org_id`),
  KEY `idx_school_class_reassignment` (`org_id`,`needs_reassignment`),
  CONSTRAINT `fk_school_class_subject` FOREIGN KEY (`subject_id`, `org_id`) REFERENCES `subject` (`id`, `org_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_school_class_teacher` FOREIGN KEY (`teacher_id`, `org_id`) REFERENCES `staff_profile` (`user_id`, `org_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_school_class_cancel_state` CHECK ((`cancel_state` in (_utf8mb4'NONE',_utf8mb4'PENDING'))),
  CONSTRAINT `chk_school_class_close_state` CHECK ((`close_state` in (_utf8mb4'NONE',_utf8mb4'PENDING',_utf8mb4'CLOSED'))),
  CONSTRAINT `chk_school_class_dates` CHECK (((`start_date` is null) or (`end_date` is null) or (`end_date` >= `start_date`))),
  CONSTRAINT `chk_school_class_status` CHECK ((`status` in (_utf8mb4'CHUA_BAT_DAU',_utf8mb4'DANG_DIEN_RA',_utf8mb4'DA_KET_THUC',_utf8mb4'DA_HUY')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `school_class`
--

LOCK TABLES `school_class` WRITE;
/*!40000 ALTER TABLE `school_class` DISABLE KEYS */;
/*!40000 ALTER TABLE `school_class` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `specialty`
--

DROP TABLE IF EXISTS `specialty`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `specialty` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `name_unaccented` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `category_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_specialty_id_org` (`id`,`org_id`),
  UNIQUE KEY `uq_specialty_org_name` (`org_id`,`name_unaccented`),
  KEY `idx_specialty_category` (`category_id`),
  KEY `fk_specialty_category` (`category_id`,`org_id`),
  CONSTRAINT `fk_specialty_category` FOREIGN KEY (`category_id`, `org_id`) REFERENCES `subject_category` (`id`, `org_id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `specialty`
--

LOCK TABLES `specialty` WRITE;
/*!40000 ALTER TABLE `specialty` DISABLE KEYS */;
/*!40000 ALTER TABLE `specialty` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `staff`
--

DROP TABLE IF EXISTS `staff`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `staff` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT (uuid()),
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `account_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `code` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `full_name` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `position` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `department` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('active','inactive','on_leave','resigned') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'active',
  `deleted_at` datetime(3) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_staff_org_code` (`org_id`,`code`),
  UNIQUE KEY `uq_staff_account` (`account_id`),
  KEY `idx_staff_org_status` (`org_id`,`status`,`deleted_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `staff`
--

LOCK TABLES `staff` WRITE;
/*!40000 ALTER TABLE `staff` DISABLE KEYS */;
/*!40000 ALTER TABLE `staff` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `staff_profile`
--

DROP TABLE IF EXISTS `staff_profile`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `staff_profile` (
  `user_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `staff_code` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `full_name` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `full_name_unaccented` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `phone` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `email` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `version` bigint NOT NULL DEFAULT '0',
  `created_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `updated_at` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `uq_staff_profile_user_org` (`user_id`,`org_id`),
  UNIQUE KEY `uq_staff_profile_org_code` (`org_id`,`staff_code`),
  KEY `idx_staff_profile_org_name` (`org_id`,`full_name_unaccented`),
  CONSTRAINT `fk_staff_profile_member` FOREIGN KEY (`user_id`, `org_id`) REFERENCES `department_member` (`user_id`, `org_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `staff_profile`
--

LOCK TABLES `staff_profile` WRITE;
/*!40000 ALTER TABLE `staff_profile` DISABLE KEYS */;
/*!40000 ALTER TABLE `staff_profile` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `student`
--

DROP TABLE IF EXISTS `student`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `student` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `student_code` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `full_name` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `date_of_birth` date DEFAULT NULL,
  `email` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `phone` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'active',
  `created_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(3) NOT NULL,
  `updated_at` datetime(3) DEFAULT NULL,
  `deleted_at` datetime(3) DEFAULT NULL,
  `account_username` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `account_created_at` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_student_org_code` (`org_id`,`student_code`),
  KEY `idx_student_org_deleted` (`org_id`,`deleted_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `student`
--

LOCK TABLES `student` WRITE;
/*!40000 ALTER TABLE `student` DISABLE KEYS */;
/*!40000 ALTER TABLE `student` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `student_legacy_20261106`
--

DROP TABLE IF EXISTS `student_legacy_20261106`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `student_legacy_20261106` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT (uuid()),
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `account_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `code` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `full_name` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `dob` date DEFAULT NULL,
  `gender` enum('male','female','other') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `phone` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `email` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('active','inactive','graduated','withdrawn') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'active',
  `deleted_at` datetime(3) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_student_org_code` (`org_id`,`code`),
  UNIQUE KEY `uq_student_account` (`account_id`),
  KEY `idx_student_org_status` (`org_id`,`status`,`deleted_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `student_legacy_20261106`
--

LOCK TABLES `student_legacy_20261106` WRITE;
/*!40000 ALTER TABLE `student_legacy_20261106` DISABLE KEYS */;
/*!40000 ALTER TABLE `student_legacy_20261106` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `subject`
--

DROP TABLE IF EXISTS `subject`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `subject` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `code` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `name` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `name_unaccented` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(1000) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `updated_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) DEFAULT NULL,
  `category_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `room_requirement` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ANY',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_subject_id_org` (`id`,`org_id`),
  UNIQUE KEY `uq_subject_org_name` (`org_id`,`name_unaccented`),
  UNIQUE KEY `uq_subject_org_code` (`org_id`,`code`),
  KEY `idx_subject_category` (`category_id`),
  KEY `fk_subject_category` (`category_id`,`org_id`),
  CONSTRAINT `fk_subject_category` FOREIGN KEY (`category_id`, `org_id`) REFERENCES `subject_category` (`id`, `org_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_subject_room_requirement` CHECK ((`room_requirement` in (_utf8mb4'ANY',_utf8mb4'COMPUTER')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `subject`
--

LOCK TABLES `subject` WRITE;
/*!40000 ALTER TABLE `subject` DISABLE KEYS */;
/*!40000 ALTER TABLE `subject` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `subject_category`
--

DROP TABLE IF EXISTS `subject_category`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `subject_category` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `name_unaccented` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `updated_at` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_subject_category_id_org` (`id`,`org_id`),
  UNIQUE KEY `uq_subject_category_org_name` (`org_id`,`name_unaccented`),
  KEY `idx_subject_category_org_active` (`org_id`,`is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `subject_category`
--

LOCK TABLES `subject_category` WRITE;
/*!40000 ALTER TABLE `subject_category` DISABLE KEYS */;
/*!40000 ALTER TABLE `subject_category` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `teacher`
--

DROP TABLE IF EXISTS `teacher`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `teacher` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT (uuid()),
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `account_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `code` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `full_name` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `specialization` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `contract_type` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `phone` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `email` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('active','inactive','on_leave','resigned') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'active',
  `deleted_at` datetime(3) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_teacher_org_code` (`org_id`,`code`),
  UNIQUE KEY `uq_teacher_account` (`account_id`),
  KEY `idx_teacher_org_status` (`org_id`,`status`,`deleted_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `teacher`
--

LOCK TABLES `teacher` WRITE;
/*!40000 ALTER TABLE `teacher` DISABLE KEYS */;
/*!40000 ALTER TABLE `teacher` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `teacher_profile`
--

DROP TABLE IF EXISTS `teacher_profile`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `teacher_profile` (
  `user_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `contract_type` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `teaching_status` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'DANG_DAY',
  `version` bigint NOT NULL DEFAULT '0',
  `created_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `updated_at` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `uq_teacher_profile_user_org` (`user_id`,`org_id`),
  KEY `idx_teacher_profile_org_status` (`org_id`,`teaching_status`),
  CONSTRAINT `fk_teacher_profile_staff` FOREIGN KEY (`user_id`, `org_id`) REFERENCES `staff_profile` (`user_id`, `org_id`) ON DELETE CASCADE,
  CONSTRAINT `chk_teacher_profile_contract` CHECK (((`contract_type` is null) or (`contract_type` in (_utf8mb4'CO_HUU',_utf8mb4'THINH_GIANG')))),
  CONSTRAINT `chk_teacher_profile_status` CHECK ((`teaching_status` in (_utf8mb4'DANG_DAY',_utf8mb4'TAM_NGHI',_utf8mb4'NGHI_VIEC')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `teacher_profile`
--

LOCK TABLES `teacher_profile` WRITE;
/*!40000 ALTER TABLE `teacher_profile` DISABLE KEYS */;
/*!40000 ALTER TABLE `teacher_profile` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `teacher_specialty`
--

DROP TABLE IF EXISTS `teacher_specialty`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `teacher_specialty` (
  `user_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `specialty_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`user_id`,`specialty_id`),
  KEY `idx_teacher_specialty_specialty` (`specialty_id`,`org_id`),
  KEY `fk_teacher_specialty_teacher` (`user_id`,`org_id`),
  CONSTRAINT `fk_teacher_specialty_specialty` FOREIGN KEY (`specialty_id`, `org_id`) REFERENCES `specialty` (`id`, `org_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_teacher_specialty_teacher` FOREIGN KEY (`user_id`, `org_id`) REFERENCES `teacher_profile` (`user_id`, `org_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `teacher_specialty`
--

LOCK TABLES `teacher_specialty` WRITE;
/*!40000 ALTER TABLE `teacher_specialty` DISABLE KEYS */;
/*!40000 ALTER TABLE `teacher_specialty` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `teacher_subject`
--

DROP TABLE IF EXISTS `teacher_subject`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `teacher_subject` (
  `teacher_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `subject_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'APPROVED',
  `source` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'MANUAL',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `user_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `approved_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `approved_at` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`teacher_id`,`subject_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `teacher_subject`
--

LOCK TABLES `teacher_subject` WRITE;
/*!40000 ALTER TABLE `teacher_subject` DISABLE KEYS */;
/*!40000 ALTER TABLE `teacher_subject` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `transfer_approval`
--

DROP TABLE IF EXISTS `transfer_approval`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `transfer_approval` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `request_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `step` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `decision` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `decided_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `decided_at` datetime(3) DEFAULT NULL,
  `note` varchar(1000) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_transfer_approval_step` (`request_id`,`step`),
  KEY `idx_transfer_approval_pending` (`org_id`,`step`,`decision`),
  CONSTRAINT `fk_transfer_approval_request` FOREIGN KEY (`request_id`) REFERENCES `transfer_request` (`id`) ON DELETE CASCADE,
  CONSTRAINT `chk_transfer_decision` CHECK ((`decision` in (_utf8mb4'PENDING',_utf8mb4'APPROVED',_utf8mb4'REJECTED'))),
  CONSTRAINT `chk_transfer_step` CHECK ((`step` in (_utf8mb4'SOURCE_HEAD',_utf8mb4'TARGET_HEAD',_utf8mb4'HR',_utf8mb4'EMPLOYEE')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `transfer_approval`
--

LOCK TABLES `transfer_approval` WRITE;
/*!40000 ALTER TABLE `transfer_approval` DISABLE KEYS */;
/*!40000 ALTER TABLE `transfer_approval` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `transfer_request`
--

DROP TABLE IF EXISTS `transfer_request`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `transfer_request` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `from_department_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `to_department_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `reason` varchar(1000) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `requested_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `requested_at` datetime(3) NOT NULL,
  `applied_at` datetime(3) DEFAULT NULL,
  `applied_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_transfer_request_org_status` (`org_id`,`status`),
  KEY `idx_transfer_request_user` (`org_id`,`user_id`),
  KEY `idx_transfer_org_status` (`org_id`,`status`),
  KEY `idx_transfer_user` (`org_id`,`user_id`,`status`),
  KEY `idx_transfer_requester` (`org_id`,`requested_by`),
  CONSTRAINT `chk_transfer_status` CHECK ((`status` in (_utf8mb4'PENDING',_utf8mb4'APPROVED',_utf8mb4'REJECTED',_utf8mb4'CANCELLED')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `transfer_request`
--

LOCK TABLES `transfer_request` WRITE;
/*!40000 ALTER TABLE `transfer_request` DISABLE KEYS */;
/*!40000 ALTER TABLE `transfer_request` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-17 19:33:26
-- MySQL dump 10.13  Distrib 8.0.46, for Win64 (x86_64)
--
-- Host: localhost    Database: mems_identity_db
-- ------------------------------------------------------
-- Server version	8.0.41

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `account`
--

DROP TABLE IF EXISTS `account`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `account` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT (uuid()),
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `username` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `password_hash` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `failed_login_attempts` smallint unsigned NOT NULL DEFAULT '0',
  `locked_until` datetime(3) DEFAULT NULL,
  `last_login_at` datetime(3) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  `must_change_password` bit(1) DEFAULT NULL,
  `provisioned_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_account_username` (`username`),
  KEY `idx_account_org_status` (`org_id`,`status`),
  CONSTRAINT `fk_account_org` FOREIGN KEY (`org_id`) REFERENCES `organization` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `account`
--

LOCK TABLES `account` WRITE;
/*!40000 ALTER TABLE `account` DISABLE KEYS */;
INSERT INTO `account` VALUES ('a866f94f-1f28-47f0-9a4f-1165dd3f1350','eed510cb-3f2c-4b2d-94ac-44110af48d9e','admin','admin@local.mems','$2a$10$gK7KQgUBA4RQVaxuKtt4BeH4pjb..QJ2Jn7qNS0papBDfRg5IsbSu','active',0,NULL,'2026-12-17 09:10:51.880','2026-12-17 16:08:03.241','2026-12-17 16:10:51.887',_binary '\0',NULL);
/*!40000 ALTER TABLE `account` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `account_role`
--

DROP TABLE IF EXISTS `account_role`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `account_role` (
  `account_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `role_id` bigint unsigned NOT NULL,
  `assigned_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`account_id`,`role_id`),
  KEY `role_id` (`role_id`),
  CONSTRAINT `account_role_ibfk_1` FOREIGN KEY (`account_id`) REFERENCES `account` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `account_role_ibfk_2` FOREIGN KEY (`role_id`) REFERENCES `role` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `account_role`
--

LOCK TABLES `account_role` WRITE;
/*!40000 ALTER TABLE `account_role` DISABLE KEYS */;
INSERT INTO `account_role` VALUES ('a866f94f-1f28-47f0-9a4f-1165dd3f1350',277,'2026-12-17 16:08:03.243');
/*!40000 ALTER TABLE `account_role` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `audit_log`
--

DROP TABLE IF EXISTS `audit_log`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `audit_log` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT (uuid()),
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `actor_account_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `action` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `entity_type` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `entity_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `old_value` json DEFAULT NULL,
  `new_value` json DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `idx_audit_org_time` (`org_id`,`created_at`),
  KEY `actor_account_id` (`actor_account_id`),
  CONSTRAINT `audit_log_ibfk_1` FOREIGN KEY (`org_id`) REFERENCES `organization` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `audit_log_ibfk_2` FOREIGN KEY (`actor_account_id`) REFERENCES `account` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `audit_log`
--

LOCK TABLES `audit_log` WRITE;
/*!40000 ALTER TABLE `audit_log` DISABLE KEYS */;
/*!40000 ALTER TABLE `audit_log` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `module`
--

DROP TABLE IF EXISTS `module`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `module` (
  `code` varchar(60) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(150) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_core` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `module`
--

LOCK TABLES `module` WRITE;
/*!40000 ALTER TABLE `module` DISABLE KEYS */;
INSERT INTO `module` VALUES ('FACILITY_MANAGEMENT','Quản lý cơ sở vật chất',1,0),('SCHEDULE_MANAGEMENT','Quản lý lịch học',1,1),('STUDENT_MANAGEMENT','Quản lý đào tạo',1,1),('TEACHER_ASSIGNMENT','Phân công giáo viên',1,0);
/*!40000 ALTER TABLE `module` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `module_config`
--

DROP TABLE IF EXISTS `module_config`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `module_config` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT (uuid()),
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `module` enum('student_management','teacher_management','class_management','schedule_management','staff_management','classroom_management','computer_room_management','equipment_management','teacher_assignment','room_usage_management') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `enabled` tinyint(1) NOT NULL DEFAULT '0',
  `updated_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_module_config_org_module` (`org_id`,`module`),
  KEY `updated_by` (`updated_by`),
  CONSTRAINT `module_config_ibfk_1` FOREIGN KEY (`org_id`) REFERENCES `organization` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `module_config_ibfk_2` FOREIGN KEY (`updated_by`) REFERENCES `account` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `module_config`
--

LOCK TABLES `module_config` WRITE;
/*!40000 ALTER TABLE `module_config` DISABLE KEYS */;
/*!40000 ALTER TABLE `module_config` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `module_legacy_map`
--

DROP TABLE IF EXISTS `module_legacy_map`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `module_legacy_map` (
  `legacy_code` varchar(60) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `canonical_code` varchar(60) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`legacy_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `module_legacy_map`
--

LOCK TABLES `module_legacy_map` WRITE;
/*!40000 ALTER TABLE `module_legacy_map` DISABLE KEYS */;
/*!40000 ALTER TABLE `module_legacy_map` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `organization`
--

DROP TABLE IF EXISTS `organization`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `organization` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT (uuid()),
  `name` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `org_type` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `contact_email` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `contact_phone` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `approved_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `approved_at` datetime(3) DEFAULT NULL,
  `rejection_reason` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `idx_org_status` (`status`),
  KEY `fk_org_approved_by` (`approved_by`),
  CONSTRAINT `fk_org_approved_by` FOREIGN KEY (`approved_by`) REFERENCES `account` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `organization`
--

LOCK TABLES `organization` WRITE;
/*!40000 ALTER TABLE `organization` DISABLE KEYS */;
INSERT INTO `organization` VALUES ('eed510cb-3f2c-4b2d-94ac-44110af48d9e','Default Organization','school','active',NULL,NULL,NULL,NULL,NULL,'2026-12-17 16:08:03.143','2026-12-17 16:08:03.143');
/*!40000 ALTER TABLE `organization` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `organization_module`
--

DROP TABLE IF EXISTS `organization_module`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `organization_module` (
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `module_code` varchar(60) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'requested',
  `disabled_at` datetime(3) DEFAULT NULL,
  `locked_by_admin` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `locked_reason` varchar(1000) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `locked_at` datetime(3) DEFAULT NULL,
  `status_before_lock` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`org_id`,`module_code`),
  KEY `fk_org_module_module` (`module_code`),
  KEY `idx_org_module_status` (`status`),
  CONSTRAINT `fk_org_module_module` FOREIGN KEY (`module_code`) REFERENCES `module` (`code`),
  CONSTRAINT `fk_org_module_org` FOREIGN KEY (`org_id`) REFERENCES `organization` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `organization_module`
--

LOCK TABLES `organization_module` WRITE;
/*!40000 ALTER TABLE `organization_module` DISABLE KEYS */;
INSERT INTO `organization_module` VALUES ('eed510cb-3f2c-4b2d-94ac-44110af48d9e','FACILITY_MANAGEMENT','active',NULL,NULL,NULL,NULL,NULL),('eed510cb-3f2c-4b2d-94ac-44110af48d9e','SCHEDULE_MANAGEMENT','active',NULL,NULL,NULL,NULL,NULL),('eed510cb-3f2c-4b2d-94ac-44110af48d9e','STUDENT_MANAGEMENT','active',NULL,NULL,NULL,NULL,NULL);
/*!40000 ALTER TABLE `organization_module` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `password_reset_token`
--

DROP TABLE IF EXISTS `password_reset_token`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `password_reset_token` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT (uuid()),
  `account_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `token_hash` char(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `expires_at` datetime(3) NOT NULL,
  `used_at` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_reset_hash` (`token_hash`),
  KEY `idx_reset_account` (`account_id`),
  CONSTRAINT `password_reset_token_ibfk_1` FOREIGN KEY (`account_id`) REFERENCES `account` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `password_reset_token`
--

LOCK TABLES `password_reset_token` WRITE;
/*!40000 ALTER TABLE `password_reset_token` DISABLE KEYS */;
/*!40000 ALTER TABLE `password_reset_token` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `permission`
--

DROP TABLE IF EXISTS `permission`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `permission` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `code` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `module_code` varchar(60) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `allowed_scopes` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`)
) ENGINE=InnoDB AUTO_INCREMENT=1208 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `permission`
--

LOCK TABLES `permission` WRITE;
/*!40000 ALTER TABLE `permission` DISABLE KEYS */;
INSERT INTO `permission` VALUES (1076,'employee.view','View employees',NULL,'DEPARTMENT,ORGANIZATION'),(1077,'employee.create','Create employees',NULL,'DEPARTMENT,ORGANIZATION'),(1078,'employee.edit','Edit employee profiles',NULL,'DEPARTMENT,ORGANIZATION'),(1079,'employee.delete','Remove employees',NULL,'DEPARTMENT,ORGANIZATION'),(1080,'employee.reset_password','Reset employee passwords',NULL,'DEPARTMENT,ORGANIZATION'),(1081,'employee.assign_position','Assign positions to employees',NULL,'DEPARTMENT,ORGANIZATION'),(1082,'employee.view_detail','View sensitive employee details',NULL,'DEPARTMENT,ORGANIZATION'),(1083,'employee.resign','Request employee resignation',NULL,'DEPARTMENT,ORGANIZATION'),(1084,'employee.approve_resignation','Approve or reject resignation requests',NULL,'DEPARTMENT,ORGANIZATION'),(1085,'employee.transfer','Initiate department transfer requests',NULL,'DEPARTMENT,ORGANIZATION'),(1086,'employee.approve_transfer','Approve the HR step of department transfers',NULL,'DEPARTMENT,ORGANIZATION'),(1087,'teacher.change_status','Change a teacher\'s teaching status',NULL,'DEPARTMENT,ORGANIZATION'),(1088,'position.view','View positions',NULL,'DEPARTMENT,ORGANIZATION'),(1089,'position.manage','Create, update and delete positions',NULL,'DEPARTMENT,ORGANIZATION'),(1090,'department.view','View departments',NULL,'DEPARTMENT,ORGANIZATION'),(1091,'department.manage','Create, update and delete departments',NULL,'ORGANIZATION'),(1092,'student.view','View students','STUDENT_MANAGEMENT','ORGANIZATION'),(1093,'student.create','Create students','STUDENT_MANAGEMENT','ORGANIZATION'),(1094,'student.edit','Edit students','STUDENT_MANAGEMENT','ORGANIZATION'),(1095,'student.delete','Delete students','STUDENT_MANAGEMENT','ORGANIZATION'),(1096,'student.create_account','Create login accounts for students','STUDENT_MANAGEMENT','ORGANIZATION'),(1097,'class.view','View classes','STUDENT_MANAGEMENT','DEPARTMENT,ORGANIZATION'),(1098,'class.create','Create classes','STUDENT_MANAGEMENT','ORGANIZATION'),(1099,'class.edit','Edit classes','STUDENT_MANAGEMENT','ORGANIZATION'),(1100,'class.delete','Delete classes','STUDENT_MANAGEMENT','ORGANIZATION'),(1101,'class.assign_teacher','Assign teachers to classes','STUDENT_MANAGEMENT','ORGANIZATION'),(1102,'class.teacher.reassign','Reassign a class to another teacher','STUDENT_MANAGEMENT','ORGANIZATION'),(1103,'class.cancel','Cancel classes','STUDENT_MANAGEMENT','ORGANIZATION'),(1104,'class.request_close','Request class closure','STUDENT_MANAGEMENT','ORGANIZATION'),(1105,'class.approve_close','Approve or reject class closure','STUDENT_MANAGEMENT','ORGANIZATION'),(1106,'class.reopen','Reopen closed classes','STUDENT_MANAGEMENT','DEPARTMENT,ORGANIZATION'),(1107,'subject.view','View subjects','STUDENT_MANAGEMENT','ORGANIZATION'),(1108,'subject.manage','Create, update and activate/deactivate subjects','STUDENT_MANAGEMENT','ORGANIZATION'),(1109,'curriculum.view','View curricula','STUDENT_MANAGEMENT','ORGANIZATION'),(1110,'curriculum.manage','Create, update and manage curricula','STUDENT_MANAGEMENT','ORGANIZATION'),(1111,'student.self_view','View own student profile',NULL,'DEPARTMENT,ORGANIZATION'),(1112,'class.self_view','View own class',NULL,'DEPARTMENT,ORGANIZATION'),(1113,'schedule.self_view','View own schedule',NULL,'DEPARTMENT,ORGANIZATION'),(1114,'schedule.view','View department schedules','SCHEDULE_MANAGEMENT','DEPARTMENT,ORGANIZATION'),(1115,'schedule.create','Create department schedules','SCHEDULE_MANAGEMENT','DEPARTMENT,ORGANIZATION'),(1116,'schedule.edit','Edit department schedules','SCHEDULE_MANAGEMENT','DEPARTMENT,ORGANIZATION'),(1117,'schedule.update','Update department schedules','SCHEDULE_MANAGEMENT','DEPARTMENT,ORGANIZATION'),(1118,'schedule.cancel_session','Cancel a schedule session','SCHEDULE_MANAGEMENT','DEPARTMENT,ORGANIZATION'),(1119,'schedule.delete','Delete department schedules','SCHEDULE_MANAGEMENT','DEPARTMENT,ORGANIZATION'),(1120,'schedule.config','Configure organization schedule','SCHEDULE_MANAGEMENT','ORGANIZATION'),(1121,'facility.view','View department facilities','FACILITY_MANAGEMENT','DEPARTMENT,ORGANIZATION'),(1122,'facility.manage','Manage department facilities','FACILITY_MANAGEMENT','DEPARTMENT,ORGANIZATION'),(1123,'facility.room.view','View rooms','FACILITY_MANAGEMENT','DEPARTMENT,ORGANIZATION'),(1124,'facility.room.create','Create rooms','FACILITY_MANAGEMENT','DEPARTMENT,ORGANIZATION'),(1125,'facility.room.update','Update rooms','FACILITY_MANAGEMENT','DEPARTMENT,ORGANIZATION'),(1126,'facility.room.delete','Delete rooms','FACILITY_MANAGEMENT','DEPARTMENT,ORGANIZATION'),(1127,'facility.equipment.view','View equipment','FACILITY_MANAGEMENT','DEPARTMENT,ORGANIZATION'),(1128,'facility.equipment.create','Create equipment','FACILITY_MANAGEMENT','DEPARTMENT,ORGANIZATION'),(1129,'facility.equipment.update','Update equipment','FACILITY_MANAGEMENT','DEPARTMENT,ORGANIZATION'),(1130,'facility.equipment.delete','Delete equipment','FACILITY_MANAGEMENT','DEPARTMENT,ORGANIZATION'),(1131,'facility.issue.report','Report facility issues','FACILITY_MANAGEMENT','DEPARTMENT,ORGANIZATION'),(1132,'facility.issue.resolve','Resolve facility issues','FACILITY_MANAGEMENT','DEPARTMENT,ORGANIZATION'),(1133,'facility.computer.manage','Manage computers and serialised components','FACILITY_MANAGEMENT','DEPARTMENT,ORGANIZATION'),(1134,'facility.computer.repair','Receive and perform computer repairs','FACILITY_MANAGEMENT','DEPARTMENT,ORGANIZATION'),(1135,'facility.stock.view','View stock, quantities and movements','FACILITY_MANAGEMENT','DEPARTMENT,ORGANIZATION'),(1136,'facility.stock.manage','Import stock, issue stock and approve issue requests','FACILITY_MANAGEMENT','DEPARTMENT,ORGANIZATION'),(1137,'facility.repair.assign','Assign repair work manually','FACILITY_MANAGEMENT','DEPARTMENT,ORGANIZATION'),(1138,'facility.repair.approve_cost','Approve repair costs','FACILITY_MANAGEMENT','DEPARTMENT,ORGANIZATION'),(1139,'facility.repair.settings','Configure escalation rules','FACILITY_MANAGEMENT','DEPARTMENT,ORGANIZATION'),(1140,'facility.report.view','View facility statistics','FACILITY_MANAGEMENT','DEPARTMENT,ORGANIZATION'),(1141,'org.audit.view','View organization audit logs',NULL,'ORGANIZATION');
/*!40000 ALTER TABLE `permission` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `permission_bundle`
--

DROP TABLE IF EXISTS `permission_bundle`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `permission_bundle` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `code` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(1000) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `allowed_scopes` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ORGANIZATION,DEPARTMENT',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_permission_bundle_code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `permission_bundle`
--

LOCK TABLES `permission_bundle` WRITE;
/*!40000 ALTER TABLE `permission_bundle` DISABLE KEYS */;
INSERT INTO `permission_bundle` VALUES ('15316d93-dfea-4ed1-8e6f-8371438fb780','FACILITY_MANAGEMENT','Quản lý cơ sở vật chất','Quản lý phòng học và thiết bị','DEPARTMENT,ORGANIZATION','2026-12-17 16:08:03.100'),('552e8eaa-67df-4c28-8544-029a5d6fb95d','HR_MANAGEMENT','Quản lý nhân sự','Quản lý nhân sự phạm vi tổ chức hoặc phòng ban','DEPARTMENT,ORGANIZATION','2026-12-17 16:08:02.986'),('660f60c6-ad36-4159-b4ae-4781de70327a','SCHEDULE_MANAGEMENT','Quản lý lịch học','Quản lý lịch học của phòng ban','DEPARTMENT,ORGANIZATION','2026-12-17 16:08:03.079'),('ccb8eebd-5bbe-4011-8602-dd0cfb93067b','ACADEMIC_MANAGEMENT','Quản lý đào tạo học sinh','Quản lý học sinh và lớp học','ORGANIZATION','2026-12-17 16:08:03.036');
/*!40000 ALTER TABLE `permission_bundle` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `permission_bundle_item`
--

DROP TABLE IF EXISTS `permission_bundle_item`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `permission_bundle_item` (
  `bundle_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `permission_code` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`bundle_id`,`permission_code`),
  CONSTRAINT `fk_permission_bundle_item_bundle` FOREIGN KEY (`bundle_id`) REFERENCES `permission_bundle` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `permission_bundle_item`
--

LOCK TABLES `permission_bundle_item` WRITE;
/*!40000 ALTER TABLE `permission_bundle_item` DISABLE KEYS */;
INSERT INTO `permission_bundle_item` VALUES ('15316d93-dfea-4ed1-8e6f-8371438fb780','facility.computer.manage'),('15316d93-dfea-4ed1-8e6f-8371438fb780','facility.computer.repair'),('15316d93-dfea-4ed1-8e6f-8371438fb780','facility.equipment.create'),('15316d93-dfea-4ed1-8e6f-8371438fb780','facility.equipment.delete'),('15316d93-dfea-4ed1-8e6f-8371438fb780','facility.equipment.update'),('15316d93-dfea-4ed1-8e6f-8371438fb780','facility.equipment.view'),('15316d93-dfea-4ed1-8e6f-8371438fb780','facility.issue.report'),('15316d93-dfea-4ed1-8e6f-8371438fb780','facility.issue.resolve'),('15316d93-dfea-4ed1-8e6f-8371438fb780','facility.manage'),('15316d93-dfea-4ed1-8e6f-8371438fb780','facility.report.view'),('15316d93-dfea-4ed1-8e6f-8371438fb780','facility.room.create'),('15316d93-dfea-4ed1-8e6f-8371438fb780','facility.room.delete'),('15316d93-dfea-4ed1-8e6f-8371438fb780','facility.room.update'),('15316d93-dfea-4ed1-8e6f-8371438fb780','facility.room.view'),('15316d93-dfea-4ed1-8e6f-8371438fb780','facility.stock.view'),('15316d93-dfea-4ed1-8e6f-8371438fb780','facility.view'),('552e8eaa-67df-4c28-8544-029a5d6fb95d','department.view'),('552e8eaa-67df-4c28-8544-029a5d6fb95d','employee.approve_resignation'),('552e8eaa-67df-4c28-8544-029a5d6fb95d','employee.approve_transfer'),('552e8eaa-67df-4c28-8544-029a5d6fb95d','employee.assign_position'),('552e8eaa-67df-4c28-8544-029a5d6fb95d','employee.create'),('552e8eaa-67df-4c28-8544-029a5d6fb95d','employee.delete'),('552e8eaa-67df-4c28-8544-029a5d6fb95d','employee.edit'),('552e8eaa-67df-4c28-8544-029a5d6fb95d','employee.reset_password'),('552e8eaa-67df-4c28-8544-029a5d6fb95d','employee.resign'),('552e8eaa-67df-4c28-8544-029a5d6fb95d','employee.transfer'),('552e8eaa-67df-4c28-8544-029a5d6fb95d','employee.view'),('552e8eaa-67df-4c28-8544-029a5d6fb95d','employee.view_detail'),('552e8eaa-67df-4c28-8544-029a5d6fb95d','position.manage'),('552e8eaa-67df-4c28-8544-029a5d6fb95d','position.view'),('552e8eaa-67df-4c28-8544-029a5d6fb95d','teacher.change_status'),('660f60c6-ad36-4159-b4ae-4781de70327a','schedule.cancel_session'),('660f60c6-ad36-4159-b4ae-4781de70327a','schedule.create'),('660f60c6-ad36-4159-b4ae-4781de70327a','schedule.delete'),('660f60c6-ad36-4159-b4ae-4781de70327a','schedule.edit'),('660f60c6-ad36-4159-b4ae-4781de70327a','schedule.update'),('660f60c6-ad36-4159-b4ae-4781de70327a','schedule.view'),('ccb8eebd-5bbe-4011-8602-dd0cfb93067b','class.assign_teacher'),('ccb8eebd-5bbe-4011-8602-dd0cfb93067b','class.cancel'),('ccb8eebd-5bbe-4011-8602-dd0cfb93067b','class.create'),('ccb8eebd-5bbe-4011-8602-dd0cfb93067b','class.delete'),('ccb8eebd-5bbe-4011-8602-dd0cfb93067b','class.edit'),('ccb8eebd-5bbe-4011-8602-dd0cfb93067b','class.reopen'),('ccb8eebd-5bbe-4011-8602-dd0cfb93067b','class.request_close'),('ccb8eebd-5bbe-4011-8602-dd0cfb93067b','class.teacher.reassign'),('ccb8eebd-5bbe-4011-8602-dd0cfb93067b','class.view'),('ccb8eebd-5bbe-4011-8602-dd0cfb93067b','curriculum.manage'),('ccb8eebd-5bbe-4011-8602-dd0cfb93067b','curriculum.view'),('ccb8eebd-5bbe-4011-8602-dd0cfb93067b','student.create'),('ccb8eebd-5bbe-4011-8602-dd0cfb93067b','student.create_account'),('ccb8eebd-5bbe-4011-8602-dd0cfb93067b','student.delete'),('ccb8eebd-5bbe-4011-8602-dd0cfb93067b','student.edit'),('ccb8eebd-5bbe-4011-8602-dd0cfb93067b','student.view'),('ccb8eebd-5bbe-4011-8602-dd0cfb93067b','subject.manage'),('ccb8eebd-5bbe-4011-8602-dd0cfb93067b','subject.view');
/*!40000 ALTER TABLE `permission_bundle_item` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `refresh_token`
--

DROP TABLE IF EXISTS `refresh_token`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `refresh_token` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT (uuid()),
  `account_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `token_hash` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `device_info` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `ip_address` varchar(45) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `issued_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `expires_at` datetime(3) NOT NULL,
  `revoked_at` datetime(3) DEFAULT NULL,
  `replaced_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `session_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_refresh_hash` (`token_hash`),
  KEY `idx_refresh_account` (`account_id`),
  KEY `idx_refresh_expires` (`expires_at`),
  KEY `replaced_by` (`replaced_by`),
  KEY `idx_refresh_session` (`session_id`),
  CONSTRAINT `fk_refresh_session` FOREIGN KEY (`session_id`) REFERENCES `user_session` (`id`),
  CONSTRAINT `refresh_token_ibfk_1` FOREIGN KEY (`account_id`) REFERENCES `account` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `refresh_token_ibfk_2` FOREIGN KEY (`replaced_by`) REFERENCES `refresh_token` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `refresh_token`
--

LOCK TABLES `refresh_token` WRITE;
/*!40000 ALTER TABLE `refresh_token` DISABLE KEYS */;
INSERT INTO `refresh_token` VALUES ('888f8044-6cce-47e2-9238-9ca7bf227cc9','a866f94f-1f28-47f0-9a4f-1165dd3f1350','2bd22160ef14d64ba8f888ef372f6c6e2fcfb8170434f98981634ec1694548d2',NULL,NULL,'2026-12-17 09:10:51.875','2026-12-24 09:10:51.875',NULL,NULL,NULL),('dbf036c3-a89b-42c8-9558-8de7891c56e9','a866f94f-1f28-47f0-9a4f-1165dd3f1350','086e8a83be3b7045b4325de8af262f9f1c345015c004775a467c30ac7778bdce',NULL,NULL,'2026-12-17 09:09:58.994','2026-12-24 09:09:58.994','2026-12-17 09:10:30.794',NULL,NULL);
/*!40000 ALTER TABLE `refresh_token` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `role`
--

DROP TABLE IF EXISTS `role`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `role` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `code` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `scope` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`)
) ENGINE=InnoDB AUTO_INCREMENT=290 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `role`
--

LOCK TABLES `role` WRITE;
/*!40000 ALTER TABLE `role` DISABLE KEYS */;
INSERT INTO `role` VALUES (276,'SUPER_ADMIN','System administrator','platform','Approves organizations and manages platform'),(277,'OWNER','OWNER','organization','Department access: OWNER'),(278,'ORG_OWNER','ORG_OWNER','organization','Department access: ORG_OWNER'),(279,'MANAGER','MANAGER','organization','Department access: MANAGER'),(280,'STAFF','STAFF','organization','Department access: STAFF'),(281,'STUDENT','STUDENT','organization','Department access: STUDENT'),(282,'TEACHER','TEACHER','organization','Department access: TEACHER');
/*!40000 ALTER TABLE `role` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `role_permission`
--

DROP TABLE IF EXISTS `role_permission`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `role_permission` (
  `role_id` bigint unsigned NOT NULL,
  `permission_id` bigint unsigned NOT NULL,
  PRIMARY KEY (`role_id`,`permission_id`),
  KEY `permission_id` (`permission_id`),
  CONSTRAINT `role_permission_ibfk_1` FOREIGN KEY (`role_id`) REFERENCES `role` (`id`) ON DELETE CASCADE,
  CONSTRAINT `role_permission_ibfk_2` FOREIGN KEY (`permission_id`) REFERENCES `permission` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `role_permission`
--

LOCK TABLES `role_permission` WRITE;
/*!40000 ALTER TABLE `role_permission` DISABLE KEYS */;
INSERT INTO `role_permission` VALUES (276,1076),(277,1076),(278,1076),(276,1077),(277,1077),(278,1077),(276,1078),(277,1078),(278,1078),(276,1079),(277,1079),(278,1079),(276,1080),(277,1080),(278,1080),(276,1081),(277,1081),(278,1081),(276,1082),(277,1082),(278,1082),(276,1083),(277,1083),(278,1083),(276,1084),(277,1084),(278,1084),(276,1085),(277,1085),(278,1085),(276,1086),(277,1086),(278,1086),(276,1087),(277,1087),(278,1087),(276,1088),(277,1088),(278,1088),(276,1089),(277,1089),(278,1089),(276,1090),(277,1090),(278,1090),(276,1091),(277,1091),(278,1091),(276,1092),(277,1092),(278,1092),(276,1093),(277,1093),(278,1093),(276,1094),(277,1094),(278,1094),(276,1095),(277,1095),(278,1095),(276,1096),(277,1096),(278,1096),(276,1097),(277,1097),(278,1097),(276,1098),(277,1098),(278,1098),(276,1099),(277,1099),(278,1099),(276,1100),(277,1100),(278,1100),(276,1101),(277,1101),(278,1101),(276,1102),(277,1102),(278,1102),(276,1103),(277,1103),(278,1103),(276,1104),(277,1104),(278,1104),(276,1105),(277,1105),(278,1105),(276,1106),(277,1106),(278,1106),(276,1107),(277,1107),(278,1107),(276,1108),(277,1108),(278,1108),(276,1109),(277,1109),(278,1109),(276,1110),(277,1110),(278,1110),(276,1111),(277,1111),(278,1111),(281,1111),(282,1111),(276,1112),(277,1112),(278,1112),(281,1112),(282,1112),(276,1113),(277,1113),(278,1113),(281,1113),(282,1113),(276,1114),(277,1114),(278,1114),(276,1115),(277,1115),(278,1115),(276,1116),(277,1116),(278,1116),(276,1117),(277,1117),(278,1117),(276,1118),(277,1118),(278,1118),(276,1119),(277,1119),(278,1119),(276,1120),(277,1120),(278,1120),(276,1121),(277,1121),(278,1121),(276,1122),(277,1122),(278,1122),(276,1123),(277,1123),(278,1123),(276,1124),(277,1124),(278,1124),(276,1125),(277,1125),(278,1125),(276,1126),(277,1126),(278,1126),(276,1127),(277,1127),(278,1127),(276,1128),(277,1128),(278,1128),(276,1129),(277,1129),(278,1129),(276,1130),(277,1130),(278,1130),(276,1131),(277,1131),(278,1131),(276,1132),(277,1132),(278,1132),(276,1133),(277,1133),(278,1133),(276,1134),(277,1134),(278,1134),(276,1135),(277,1135),(278,1135),(276,1136),(277,1136),(278,1136),(276,1137),(277,1137),(278,1137),(276,1138),(277,1138),(278,1138),(276,1139),(277,1139),(278,1139),(276,1140),(277,1140),(278,1140),(276,1141),(277,1141),(278,1141);
/*!40000 ALTER TABLE `role_permission` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user_session`
--

DROP TABLE IF EXISTS `user_session`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_session` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `account_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `device_info` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `ip_address` varchar(45) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(3) NOT NULL,
  `last_active_at` datetime(3) NOT NULL,
  `expires_at` datetime(3) NOT NULL,
  `revoked_at` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_session_account` (`account_id`),
  CONSTRAINT `fk_session_account` FOREIGN KEY (`account_id`) REFERENCES `account` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_session`
--

LOCK TABLES `user_session` WRITE;
/*!40000 ALTER TABLE `user_session` DISABLE KEYS */;
/*!40000 ALTER TABLE `user_session` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-17 19:33:26
-- MySQL dump 10.13  Distrib 8.0.46, for Win64 (x86_64)
--
-- Host: localhost    Database: mems_schedule_db
-- ------------------------------------------------------
-- Server version	8.0.41

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `class`
--

DROP TABLE IF EXISTS `class`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `class` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT (uuid()),
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `code` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `subject` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `max_size` int NOT NULL,
  `start_date` date NOT NULL,
  `end_date` date NOT NULL,
  `status` enum('draft','ongoing','closed') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'draft',
  `deleted_at` datetime(3) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_class_org_code` (`org_id`,`code`),
  KEY `idx_class_org_status` (`org_id`,`status`,`deleted_at`),
  CONSTRAINT `chk_class_dates` CHECK ((`end_date` >= `start_date`)),
  CONSTRAINT `chk_class_size` CHECK ((`max_size` > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `class`
--

LOCK TABLES `class` WRITE;
/*!40000 ALTER TABLE `class` DISABLE KEYS */;
/*!40000 ALTER TABLE `class` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `class_enrollment`
--

DROP TABLE IF EXISTS `class_enrollment`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `class_enrollment` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT (uuid()),
  `class_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `student_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `enrolled_at` date NOT NULL DEFAULT (curdate()),
  `status` enum('active','dropped','completed') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'active',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_enrollment_class_student` (`class_id`,`student_id`),
  KEY `idx_enrollment_student` (`student_id`),
  CONSTRAINT `class_enrollment_ibfk_1` FOREIGN KEY (`class_id`) REFERENCES `class` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `class_enrollment`
--

LOCK TABLES `class_enrollment` WRITE;
/*!40000 ALTER TABLE `class_enrollment` DISABLE KEYS */;
/*!40000 ALTER TABLE `class_enrollment` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `class_slot_rule`
--

DROP TABLE IF EXISTS `class_slot_rule`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `class_slot_rule` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `class_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `weekday` tinyint NOT NULL,
  `from_period` int NOT NULL,
  `to_period` int NOT NULL,
  `is_off` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_class_slot_rule` (`org_id`,`class_id`,`weekday`,`from_period`,`to_period`),
  KEY `idx_class_slot_rule_class` (`org_id`,`class_id`),
  CONSTRAINT `chk_class_slot_from` CHECK ((`from_period` >= 1)),
  CONSTRAINT `chk_class_slot_range` CHECK ((`to_period` >= `from_period`)),
  CONSTRAINT `chk_class_slot_weekday` CHECK ((`weekday` between 1 and 7))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `class_slot_rule`
--

LOCK TABLES `class_slot_rule` WRITE;
/*!40000 ALTER TABLE `class_slot_rule` DISABLE KEYS */;
/*!40000 ALTER TABLE `class_slot_rule` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `schedule_draft`
--

DROP TABLE IF EXISTS `schedule_draft`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `schedule_draft` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `department_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(16) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'DRAFT',
  `params` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `summary` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `created_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `confirmed_at` datetime(3) DEFAULT NULL,
  `updated_at` datetime(3) DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `idx_schedule_draft_org_dept` (`org_id`,`department_id`,`created_at`),
  KEY `idx_schedule_draft_org_status` (`org_id`,`status`),
  CONSTRAINT `chk_schedule_draft_status` CHECK ((`status` in (_cp850'DRAFT',_cp850'CONFIRMED',_cp850'DISCARDED')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `schedule_draft`
--

LOCK TABLES `schedule_draft` WRITE;
/*!40000 ALTER TABLE `schedule_draft` DISABLE KEYS */;
/*!40000 ALTER TABLE `schedule_draft` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `schedule_draft_item`
--

DROP TABLE IF EXISTS `schedule_draft_item`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `schedule_draft_item` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `draft_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `class_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `subject_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `teacher_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `teacher_name` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `room_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `room_code` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `subject_name` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `start_time` datetime(3) NOT NULL,
  `end_time` datetime(3) NOT NULL,
  `week_no` int NOT NULL,
  `is_exception` tinyint(1) NOT NULL DEFAULT '0',
  `exception_type` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `exception_reason` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_manual_edit` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  KEY `idx_draft_item_draft` (`draft_id`),
  KEY `idx_draft_item_draft_class` (`draft_id`,`class_id`),
  CONSTRAINT `fk_draft_item_draft` FOREIGN KEY (`draft_id`) REFERENCES `schedule_draft` (`id`) ON DELETE CASCADE,
  CONSTRAINT `chk_draft_item_exception` CHECK (((`exception_type` is null) or (`exception_type` in (_cp850'ROOM_CHANGED',_cp850'PERIOD_CHANGED',_cp850'DAY_CHANGED')))),
  CONSTRAINT `chk_draft_item_range` CHECK ((`end_time` > `start_time`)),
  CONSTRAINT `chk_draft_item_week` CHECK ((`week_no` >= 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `schedule_draft_item`
--

LOCK TABLES `schedule_draft_item` WRITE;
/*!40000 ALTER TABLE `schedule_draft_item` DISABLE KEYS */;
/*!40000 ALTER TABLE `schedule_draft_item` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `schedule_draft_unscheduled`
--

DROP TABLE IF EXISTS `schedule_draft_unscheduled`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `schedule_draft_unscheduled` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `draft_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `class_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `subject_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `session_no` int DEFAULT NULL,
  `reason` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_draft_unscheduled_draft` (`draft_id`),
  CONSTRAINT `fk_draft_unscheduled_draft` FOREIGN KEY (`draft_id`) REFERENCES `schedule_draft` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `schedule_draft_unscheduled`
--

LOCK TABLES `schedule_draft_unscheduled` WRITE;
/*!40000 ALTER TABLE `schedule_draft_unscheduled` DISABLE KEYS */;
/*!40000 ALTER TABLE `schedule_draft_unscheduled` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `schedule_resource_lock`
--

DROP TABLE IF EXISTS `schedule_resource_lock`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `schedule_resource_lock` (
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `resource_type` enum('teacher','room') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `resource_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`org_id`,`resource_type`,`resource_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `schedule_resource_lock`
--

LOCK TABLES `schedule_resource_lock` WRITE;
/*!40000 ALTER TABLE `schedule_resource_lock` DISABLE KEYS */;
/*!40000 ALTER TABLE `schedule_resource_lock` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `session`
--

DROP TABLE IF EXISTS `session`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `session` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT (uuid()),
  `class_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `department_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `teacher_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `room_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `start_time` datetime(3) NOT NULL,
  `end_time` datetime(3) NOT NULL,
  `status` enum('scheduled','cancelled','completed') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'scheduled',
  `deleted_at` datetime(3) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  `teacher_name` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `room_code` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `subject_name` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `subject_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_session_teacher_time` (`teacher_id`,`start_time`,`end_time`),
  KEY `idx_session_room_time` (`room_id`,`start_time`,`end_time`),
  KEY `idx_session_class` (`class_id`),
  KEY `idx_session_class_subject` (`class_id`,`subject_id`),
  CONSTRAINT `session_ibfk_1` FOREIGN KEY (`class_id`) REFERENCES `class` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_session_time` CHECK ((`end_time` > `start_time`))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `session`
--

LOCK TABLES `session` WRITE;
/*!40000 ALTER TABLE `session` DISABLE KEYS */;
/*!40000 ALTER TABLE `session` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `teacher_assignment`
--

DROP TABLE IF EXISTS `teacher_assignment`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `teacher_assignment` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT (uuid()),
  `class_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `teacher_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `assigned_at` date NOT NULL DEFAULT (curdate()),
  `status` enum('active','ended') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'active',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_assignment_class_teacher` (`class_id`,`teacher_id`),
  KEY `idx_assignment_teacher` (`teacher_id`),
  CONSTRAINT `teacher_assignment_ibfk_1` FOREIGN KEY (`class_id`) REFERENCES `class` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `teacher_assignment`
--

LOCK TABLES `teacher_assignment` WRITE;
/*!40000 ALTER TABLE `teacher_assignment` DISABLE KEYS */;
/*!40000 ALTER TABLE `teacher_assignment` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `teacher_availability`
--

DROP TABLE IF EXISTS `teacher_availability`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `teacher_availability` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `teacher_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `weekday` tinyint NOT NULL,
  `from_period` int NOT NULL,
  `to_period` int NOT NULL,
  `kind` varchar(16) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_teacher_availability` (`org_id`,`teacher_id`,`weekday`,`from_period`,`to_period`),
  KEY `idx_teacher_availability_teacher` (`org_id`,`teacher_id`),
  CONSTRAINT `chk_teacher_availability_from` CHECK ((`from_period` >= 1)),
  CONSTRAINT `chk_teacher_availability_kind` CHECK ((`kind` in (_cp850'AVAILABLE',_cp850'UNAVAILABLE'))),
  CONSTRAINT `chk_teacher_availability_range` CHECK ((`to_period` >= `from_period`)),
  CONSTRAINT `chk_teacher_availability_weekday` CHECK ((`weekday` between 1 and 7))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `teacher_availability`
--

LOCK TABLES `teacher_availability` WRITE;
/*!40000 ALTER TABLE `teacher_availability` DISABLE KEYS */;
/*!40000 ALTER TABLE `teacher_availability` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `time_slot`
--

DROP TABLE IF EXISTS `time_slot`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `time_slot` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `period_no` int NOT NULL,
  `name` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `start_time` time NOT NULL,
  `end_time` time NOT NULL,
  `joins_next` tinyint(1) NOT NULL DEFAULT '0',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_time_slot_org_period` (`org_id`,`period_no`),
  KEY `idx_time_slot_org_active` (`org_id`,`is_active`),
  CONSTRAINT `chk_time_slot_period` CHECK ((`period_no` >= 1)),
  CONSTRAINT `chk_time_slot_range` CHECK ((`end_time` > `start_time`))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `time_slot`
--

LOCK TABLES `time_slot` WRITE;
/*!40000 ALTER TABLE `time_slot` DISABLE KEYS */;
/*!40000 ALTER TABLE `time_slot` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-17 19:33:27
-- MySQL dump 10.13  Distrib 8.0.46, for Win64 (x86_64)
--
-- Host: localhost    Database: mems_facility_db
-- ------------------------------------------------------
-- Server version	8.0.41

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `classroom`
--

DROP TABLE IF EXISTS `classroom`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `classroom` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT (uuid()),
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `code` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `building` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `floor` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `capacity` int NOT NULL,
  `room_type` enum('classroom','computer_room') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'classroom',
  `status` enum('ACTIVE','INACTIVE') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `deleted_at` datetime(3) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  `department_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `room_type_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `version` bigint NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_classroom_org_code` (`org_id`,`code`),
  UNIQUE KEY `uq_classroom_id_org` (`id`,`org_id`),
  KEY `idx_classroom_org_status` (`org_id`,`status`,`deleted_at`),
  KEY `idx_classroom_department` (`department_id`),
  KEY `idx_classroom_room_type` (`room_type_id`,`org_id`),
  CONSTRAINT `fk_classroom_room_type` FOREIGN KEY (`room_type_id`, `org_id`) REFERENCES `room_types` (`id`, `org_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_classroom_capacity` CHECK ((`capacity` > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `classroom`
--

LOCK TABLES `classroom` WRITE;
/*!40000 ALTER TABLE `classroom` DISABLE KEYS */;
/*!40000 ALTER TABLE `classroom` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `computer_component`
--

DROP TABLE IF EXISTS `computer_component`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `computer_component` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT (uuid()),
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `equipment_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `component_type` enum('CPU','RAM','STORAGE','GPU','MAINBOARD','PSU','MONITOR','KEYBOARD','MOUSE','OTHER') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `brand` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `model` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `serial_number` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `installed_at` datetime(3) DEFAULT NULL,
  `status` enum('IN_USE','IN_STOCK','ISSUED','FAULTY_STOCK','WARRANTY','SCRAPPED') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'IN_STOCK',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_component_org_serial` (`org_id`,`serial_number`),
  UNIQUE KEY `uq_component_id_org` (`id`,`org_id`),
  KEY `idx_component_equipment` (`equipment_id`,`status`),
  KEY `idx_component_org_status` (`org_id`,`status`),
  KEY `fk_component_equipment` (`equipment_id`,`org_id`),
  CONSTRAINT `fk_component_equipment` FOREIGN KEY (`equipment_id`, `org_id`) REFERENCES `equipment` (`id`, `org_id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `computer_component`
--

LOCK TABLES `computer_component` WRITE;
/*!40000 ALTER TABLE `computer_component` DISABLE KEYS */;
/*!40000 ALTER TABLE `computer_component` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `computer_room`
--

DROP TABLE IF EXISTS `computer_room`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `computer_room` (
  `classroom_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `machine_count` int NOT NULL,
  `spec_description` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `installed_software` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  PRIMARY KEY (`classroom_id`),
  CONSTRAINT `computer_room_ibfk_1` FOREIGN KEY (`classroom_id`) REFERENCES `classroom` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_computer_room_machines` CHECK ((`machine_count` >= 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `computer_room`
--

LOCK TABLES `computer_room` WRITE;
/*!40000 ALTER TABLE `computer_room` DISABLE KEYS */;
/*!40000 ALTER TABLE `computer_room` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `equipment`
--

DROP TABLE IF EXISTS `equipment`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `equipment` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT (uuid()),
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `room_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `asset_code` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `serial_number` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `name` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `equipment_type` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `purchase_date` date DEFAULT NULL,
  `status` enum('in_use','broken','maintenance','in_storage','retired','out_of_service') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'in_use',
  `deleted_at` datetime(3) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  `department_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_equipment_org_asset` (`org_id`,`asset_code`),
  UNIQUE KEY `uq_equipment_id_org` (`id`,`org_id`),
  UNIQUE KEY `uq_equipment_org_serial` (`org_id`,`serial_number`),
  KEY `idx_equipment_room_status` (`room_id`,`status`),
  KEY `idx_equipment_org_status` (`org_id`,`status`,`deleted_at`),
  KEY `room_id` (`room_id`,`org_id`),
  KEY `idx_equipment_department` (`org_id`,`department_id`,`status`,`deleted_at`),
  CONSTRAINT `equipment_ibfk_1` FOREIGN KEY (`room_id`, `org_id`) REFERENCES `classroom` (`id`, `org_id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `equipment`
--

LOCK TABLES `equipment` WRITE;
/*!40000 ALTER TABLE `equipment` DISABLE KEYS */;
/*!40000 ALTER TABLE `equipment` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `equipment_status_log`
--

DROP TABLE IF EXISTS `equipment_status_log`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `equipment_status_log` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT (uuid()),
  `equipment_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `incident_report_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `changed_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `old_status` enum('in_use','broken','maintenance','in_storage','retired','out_of_service') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `new_status` enum('in_use','broken','maintenance','in_storage','retired','out_of_service') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `reason` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `changed_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `idx_equipment_log_equipment` (`equipment_id`,`changed_at`),
  KEY `incident_report_id` (`incident_report_id`,`equipment_id`),
  CONSTRAINT `equipment_status_log_ibfk_1` FOREIGN KEY (`equipment_id`) REFERENCES `equipment` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `equipment_status_log_ibfk_2` FOREIGN KEY (`incident_report_id`, `equipment_id`) REFERENCES `incident_report` (`id`, `equipment_id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `equipment_status_log`
--

LOCK TABLES `equipment_status_log` WRITE;
/*!40000 ALTER TABLE `equipment_status_log` DISABLE KEYS */;
/*!40000 ALTER TABLE `equipment_status_log` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `incident_event_log`
--

DROP TABLE IF EXISTS `incident_event_log`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `incident_event_log` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT (uuid()),
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `incident_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `event_type` varchar(40) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `actor_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `detail` json DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `idx_event_incident` (`incident_id`,`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `incident_event_log`
--

LOCK TABLES `incident_event_log` WRITE;
/*!40000 ALTER TABLE `incident_event_log` DISABLE KEYS */;
/*!40000 ALTER TABLE `incident_event_log` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `incident_report`
--

DROP TABLE IF EXISTS `incident_report`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `incident_report` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT (uuid()),
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `equipment_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `reported_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `photo_url` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('open','assigned','in_progress','resolved','unresolved') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'open',
  `resolved_at` datetime(3) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  `assigned_to` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `assigned_at` datetime(3) DEFAULT NULL,
  `started_at` datetime(3) DEFAULT NULL,
  `escalation_level` int NOT NULL DEFAULT '0',
  `last_escalated_at` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_incident_id_equipment` (`id`,`equipment_id`),
  KEY `idx_incident_org_status` (`org_id`,`status`),
  KEY `idx_incident_equipment_status` (`equipment_id`,`status`),
  KEY `equipment_id` (`equipment_id`,`org_id`),
  KEY `idx_incident_assigned` (`org_id`,`status`,`assigned_to`),
  CONSTRAINT `incident_report_ibfk_1` FOREIGN KEY (`equipment_id`, `org_id`) REFERENCES `equipment` (`id`, `org_id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `incident_report`
--

LOCK TABLES `incident_report` WRITE;
/*!40000 ALTER TABLE `incident_report` DISABLE KEYS */;
/*!40000 ALTER TABLE `incident_report` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `outbox_event`
--

DROP TABLE IF EXISTS `outbox_event`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `outbox_event` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `event_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `aggregate_type` varchar(40) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `aggregate_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `aggregate_version` bigint DEFAULT NULL,
  `event_type` varchar(80) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `event_version` int NOT NULL DEFAULT '1',
  `organization_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `correlation_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `payload` json NOT NULL,
  `status` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `attempts` int NOT NULL DEFAULT '0',
  `next_attempt_at` datetime(3) NOT NULL,
  `locked_until` datetime(3) DEFAULT NULL,
  `last_error` varchar(1000) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `replayed_at` datetime(3) DEFAULT NULL,
  `replayed_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(3) NOT NULL,
  `published_at` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_outbox_event_id` (`event_id`),
  KEY `idx_outbox_due` (`status`,`next_attempt_at`),
  KEY `idx_outbox_aggregate` (`aggregate_type`,`aggregate_id`,`aggregate_version`),
  KEY `idx_outbox_org_created` (`organization_id`,`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `outbox_event`
--

LOCK TABLES `outbox_event` WRITE;
/*!40000 ALTER TABLE `outbox_event` DISABLE KEYS */;
/*!40000 ALTER TABLE `outbox_event` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `repair_cost`
--

DROP TABLE IF EXISTS `repair_cost`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `repair_cost` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT (uuid()),
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `repair_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `cost_type` enum('PURCHASED_PART','EXTERNAL_REPAIR') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `amount` decimal(14,2) NOT NULL,
  `declared_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `declared_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `status` enum('PENDING_APPROVAL','APPROVED','REJECTED') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING_APPROVAL',
  `decided_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `decided_at` datetime(3) DEFAULT NULL,
  `decision_note` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_cost_status` (`org_id`,`status`),
  KEY `fk_cost_repair` (`repair_id`),
  CONSTRAINT `fk_cost_repair` FOREIGN KEY (`repair_id`) REFERENCES `repair_record` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_cost_amount` CHECK ((`amount` >= 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `repair_cost`
--

LOCK TABLES `repair_cost` WRITE;
/*!40000 ALTER TABLE `repair_cost` DISABLE KEYS */;
/*!40000 ALTER TABLE `repair_cost` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `repair_escalation_rule`
--

DROP TABLE IF EXISTS `repair_escalation_rule`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `repair_escalation_rule` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT (uuid()),
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `level` int NOT NULL,
  `after_minutes` int NOT NULL,
  `enabled` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_escalation_org_level` (`org_id`,`level`),
  CONSTRAINT `chk_escalation_minutes` CHECK ((`after_minutes` > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `repair_escalation_rule`
--

LOCK TABLES `repair_escalation_rule` WRITE;
/*!40000 ALTER TABLE `repair_escalation_rule` DISABLE KEYS */;
/*!40000 ALTER TABLE `repair_escalation_rule` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `repair_record`
--

DROP TABLE IF EXISTS `repair_record`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `repair_record` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT (uuid()),
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `incident_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `equipment_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `repaired_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `started_at` datetime(3) DEFAULT NULL,
  `finished_at` datetime(3) DEFAULT NULL,
  `result` enum('REPAIRED','UNREPAIRABLE') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `work_description` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `unrepairable_reason` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_repair_incident` (`incident_id`),
  UNIQUE KEY `uq_repair_id_org` (`id`,`org_id`),
  KEY `fk_repair_equipment` (`equipment_id`,`org_id`),
  CONSTRAINT `fk_repair_equipment` FOREIGN KEY (`equipment_id`, `org_id`) REFERENCES `equipment` (`id`, `org_id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `repair_record`
--

LOCK TABLES `repair_record` WRITE;
/*!40000 ALTER TABLE `repair_record` DISABLE KEYS */;
/*!40000 ALTER TABLE `repair_record` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `repair_replacement`
--

DROP TABLE IF EXISTS `repair_replacement`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `repair_replacement` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT (uuid()),
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `repair_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `equipment_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `old_component_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `new_component_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `old_disposition` enum('SCRAPPED','FAULTY_STOCK','WARRANTY') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `idx_replacement_repair` (`repair_id`),
  CONSTRAINT `fk_replacement_repair` FOREIGN KEY (`repair_id`) REFERENCES `repair_record` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `repair_replacement`
--

LOCK TABLES `repair_replacement` WRITE;
/*!40000 ALTER TABLE `repair_replacement` DISABLE KEYS */;
/*!40000 ALTER TABLE `repair_replacement` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `room_equipment`
--

DROP TABLE IF EXISTS `room_equipment`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `room_equipment` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT (uuid()),
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `room_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `quantity` int NOT NULL DEFAULT '0',
  `equip_condition` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `idx_room_equipment_room` (`room_id`,`org_id`),
  CONSTRAINT `fk_room_equipment_room` FOREIGN KEY (`room_id`, `org_id`) REFERENCES `classroom` (`id`, `org_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_room_equipment_quantity` CHECK ((`quantity` >= 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `room_equipment`
--

LOCK TABLES `room_equipment` WRITE;
/*!40000 ALTER TABLE `room_equipment` DISABLE KEYS */;
/*!40000 ALTER TABLE `room_equipment` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `room_types`
--

DROP TABLE IF EXISTS `room_types`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `room_types` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT (uuid()),
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `code` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_room_types_org_code` (`org_id`,`code`),
  UNIQUE KEY `uq_room_types_id_org` (`id`,`org_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `room_types`
--

LOCK TABLES `room_types` WRITE;
/*!40000 ALTER TABLE `room_types` DISABLE KEYS */;
/*!40000 ALTER TABLE `room_types` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `stock_issue_request`
--

DROP TABLE IF EXISTS `stock_issue_request`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `stock_issue_request` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT (uuid()),
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `repair_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `requested_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('PENDING_APPROVAL','APPROVED','REJECTED','CANCELLED') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING_APPROVAL',
  `note` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `decided_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `decided_at` datetime(3) DEFAULT NULL,
  `decision_note` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `idx_issue_request_status` (`org_id`,`status`),
  KEY `fk_issue_request_repair` (`repair_id`),
  CONSTRAINT `fk_issue_request_repair` FOREIGN KEY (`repair_id`) REFERENCES `repair_record` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stock_issue_request`
--

LOCK TABLES `stock_issue_request` WRITE;
/*!40000 ALTER TABLE `stock_issue_request` DISABLE KEYS */;
/*!40000 ALTER TABLE `stock_issue_request` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `stock_issue_request_item`
--

DROP TABLE IF EXISTS `stock_issue_request_item`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `stock_issue_request_item` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT (uuid()),
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `request_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `component_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `stock_item_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `quantity` int NOT NULL,
  PRIMARY KEY (`id`),
  KEY `fk_issue_item_request` (`request_id`),
  CONSTRAINT `fk_issue_item_request` FOREIGN KEY (`request_id`) REFERENCES `stock_issue_request` (`id`) ON DELETE CASCADE,
  CONSTRAINT `chk_issue_item_one_kind` CHECK ((((`component_id` is null) + (`stock_item_id` is null)) = 1)),
  CONSTRAINT `chk_issue_item_qty` CHECK ((`quantity` > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stock_issue_request_item`
--

LOCK TABLES `stock_issue_request_item` WRITE;
/*!40000 ALTER TABLE `stock_issue_request_item` DISABLE KEYS */;
/*!40000 ALTER TABLE `stock_issue_request_item` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `stock_item`
--

DROP TABLE IF EXISTS `stock_item`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `stock_item` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT (uuid()),
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `item_code` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `category` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `brand` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `model` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `unit` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'c??i',
  `quantity_on_hand` int NOT NULL DEFAULT '0',
  `minimum_quantity` int NOT NULL DEFAULT '0',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_stock_item_org_code` (`org_id`,`item_code`),
  UNIQUE KEY `uq_stock_item_id_org` (`id`,`org_id`),
  CONSTRAINT `chk_stock_item_min` CHECK ((`minimum_quantity` >= 0)),
  CONSTRAINT `chk_stock_item_qty` CHECK ((`quantity_on_hand` >= 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stock_item`
--

LOCK TABLES `stock_item` WRITE;
/*!40000 ALTER TABLE `stock_item` DISABLE KEYS */;
/*!40000 ALTER TABLE `stock_item` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `stock_movement`
--

DROP TABLE IF EXISTS `stock_movement`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `stock_movement` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT (uuid()),
  `org_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `component_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `stock_item_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `movement_type` enum('IMPORT','ISSUE_TO_REPAIR','RETURN_TO_STOCK','CONSUME','RETURN_FAULTY','SEND_WARRANTY','SCRAP','ADJUSTMENT') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `quantity` int NOT NULL,
  `repair_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `stock_issue_request_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `note` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_by` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `idx_movement_org_created` (`org_id`,`created_at`),
  KEY `idx_movement_component` (`component_id`),
  KEY `idx_movement_item` (`stock_item_id`),
  CONSTRAINT `chk_movement_one_kind` CHECK ((((`component_id` is null) + (`stock_item_id` is null)) = 1)),
  CONSTRAINT `chk_movement_qty` CHECK ((`quantity` > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stock_movement`
--

LOCK TABLES `stock_movement` WRITE;
/*!40000 ALTER TABLE `stock_movement` DISABLE KEYS */;
/*!40000 ALTER TABLE `stock_movement` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-17 19:33:27
