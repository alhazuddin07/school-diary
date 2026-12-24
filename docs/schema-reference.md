
# School Diary - Database Schema Reference

Database: MongoDB
Database Name: school_diary
Driver: MongoDB Native Driver
ODM: None

## 1. users

Stores login accounts and user information.

| Field | Type | Description |
|---|---|---|
| _id | ObjectId | Unique user ID |
| name | string | Full name |
| email | string | Login email |
| password | string | Hashed password |
| role | string | admin, teacher, student, parent, activityCoordinator |
| image | string | Profile image URL |
| isActive | boolean | Account status |
| createdAt | Date | Creation date |
| updatedAt | Date | Last update |

## 2. students

Stores student academic information.

| Field | Type | Description |
|---|---|---|
| _id | ObjectId | Student ID |
| userId | ObjectId | Reference to users |
| studentId | string | School student ID |
| classId | ObjectId | Reference to classes |
| sectionId | ObjectId | Reference to sections |
| rollNumber | number | Class roll |
| dateOfBirth | Date | Date of birth |
| gender | string | Gender |
| address | string | Student address |
| admissionDate | Date | Admission date |

## 3. parentStudents

Links parents with their children.

| Field | Type | Description |
|---|---|---|
| _id | ObjectId | Relationship ID |
| parentId | ObjectId | Parent user ID |
| studentId | ObjectId | Student document ID |
| relationship | string | Father, Mother, Guardian |
| createdAt | Date | Creation date |

## 4. classes

Stores class information.

| Field | Type | Description |
|---|---|---|
| _id | ObjectId | Class ID |
| name | string | Class name |
| academicYear | string | Academic year |
| isActive | boolean | Status |

## 5. sections

Stores class sections.

| Field | Type | Description |
|---|---|---|
| _id | ObjectId | Section ID |
| classId | ObjectId | Reference to classes |
| name | string | Section name |

## 6. subjects

Stores academic subjects.

| Field | Type | Description |
|---|---|---|
| _id | ObjectId | Subject ID |
| name | string | Subject name |
| code | string | Subject code |
| isActive | boolean | Status |

## 7. teacherAssignments

Stores teacher class and subject assignments.

| Field | Type | Description |
|---|---|---|
| _id | ObjectId | Assignment ID |
| teacherId | ObjectId | Teacher user ID |
| classId | ObjectId | Class ID |
| sectionId | ObjectId | Section ID |
| subjectId | ObjectId | Subject ID |

## 8. dailyDiaries

Stores daily class diary entries.

| Field | Type | Description |
|---|---|---|
| _id | ObjectId | Diary ID |
| teacherId | ObjectId | Teacher user ID |
| classId | ObjectId | Class ID |
| sectionId | ObjectId | Section ID |
| subjectId | ObjectId | Subject ID |
| date | Date | Diary date |
| title | string | Diary title |
| content | string | Diary content |
| createdAt | Date | Creation date |

## 9. attendance

Stores student attendance records.

| Field | Type | Description |
|---|---|---|
| _id | ObjectId | Attendance ID |
| studentId | ObjectId | Student document ID |
| classId | ObjectId | Class ID |
| sectionId | ObjectId | Section ID |
| markedBy | ObjectId | Teacher user ID |
| date | Date | Attendance date |
| status | string | present, absent, late, excused |

## 10. leaveApplications

Stores student leave requests.

| Field | Type | Description |
|---|---|---|
| _id | ObjectId | Application ID |
| studentId | ObjectId | Student document ID |
| submittedBy | ObjectId | User who submits |
| startDate | Date | Leave start |
| endDate | Date | Leave end |
| reason | string | Leave reason |
| status | string | pending, approved, rejected |
| reviewedBy | ObjectId | Reviewing user ID |
| createdAt | Date | Submission date |

## 11. homework

Stores homework assignments.

| Field | Type | Description |
|---|---|---|
| _id | ObjectId | Homework ID |
| teacherId | ObjectId | Teacher user ID |
| classId | ObjectId | Class ID |
| sectionId | ObjectId | Section ID |
| subjectId | ObjectId | Subject ID |
| title | string | Homework title |
| description | string | Instructions |
| dueDate | Date | Submission deadline |
| createdAt | Date | Creation date |

## 12. homeworkSubmissions

Stores student homework submissions.

| Field | Type | Description |
|---|---|---|
| _id | ObjectId | Submission ID |
| homeworkId | ObjectId | Homework ID |
| studentId | ObjectId | Student ID |
| content | string | Submission content |
| fileUrl | string | Uploaded file URL |
| submittedAt | Date | Submission date |
| marks | number | Obtained marks |
| feedback | string | Teacher feedback |

## 13. studyPlans

Stores student study plans.

| Field | Type | Description |
|---|---|---|
| _id | ObjectId | Study plan ID |
| studentId | ObjectId | Student ID |
| title | string | Plan title |
| subjectId | ObjectId | Subject ID |
| date | Date | Planned date |
| startTime | string | Start time |
| endTime | string | End time |
| status | string | pending, completed |

## 14. exams

Stores examination information.

| Field | Type | Description |
|---|---|---|
| _id | ObjectId | Exam ID |
| name | string | Exam name |
| classId | ObjectId | Class ID |
| academicYear | string | Academic year |
| startDate | Date | Exam start |
| endDate | Date | Exam end |

## 15. results

Stores student examination results.

| Field | Type | Description |
|---|---|---|
| _id | ObjectId | Result ID |
| examId | ObjectId | Exam ID |
| studentId | ObjectId | Student ID |
| subjectId | ObjectId | Subject ID |
| marksObtained | number | Obtained marks |
| totalMarks | number | Maximum marks |
| grade | string | Grade |

## 16. activities

Stores extracurricular activities.

| Field | Type | Description |
|---|---|---|
| _id | ObjectId | Activity ID |
| title | string | Activity title |
| description | string | Description |
| coordinatorId | ObjectId | Coordinator user ID |
| date | Date | Activity date |
| location | string | Activity location |

## 17. activityParticipants

Stores student activity participation.

| Field | Type | Description |
|---|---|---|
| _id | ObjectId | Participation ID |
| activityId | ObjectId | Activity ID |
| studentId | ObjectId | Student ID |
| status | string | registered, attended, absent |

## 18. notifications

Stores user notifications.

| Field | Type | Description |
|---|---|---|
| _id | ObjectId | Notification ID |
| userId | ObjectId | Recipient user ID |
| title | string | Notification title |
| message | string | Notification message |
| isRead | boolean | Read status |
| createdAt | Date | Creation date |

---

## Important Database Rules

1. All relationships use MongoDB ObjectId references.
2. User passwords must always be securely hashed.
3. User email must be unique.
4. A student must not have duplicate attendance records for the same date.
5. A student can have multiple parent/guardian relationships.
6. Parents can only access their linked children's records.
7. Teachers can only manage their assigned classes and subjects.
8. Backend authorization is mandatory.
9. Zod validates incoming API data.
10. MongoDB JSON Schema validates important database documents.
