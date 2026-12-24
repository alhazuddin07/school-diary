
# School Diary - Database Design

## 1. Database Information

- Project: School Diary
- Database: MongoDB
- Database Name: school_diary
- Database Driver: MongoDB Native Driver
- ODM: None (Mongoose is not used)

## 2. Database Architecture

The application uses MongoDB collections
with ObjectId references between related documents.

## 3. Collections

### User Management
- users
- students
- parentStudents

### Academic Management
- classes
- sections
- subjects
- teacherAssignments

### Daily School Management
- dailyDiaries
- attendance
- leaveApplications

### Academic Activities
- homework
- homeworkSubmissions
- studyPlans
- exams
- results

### Extra-curricular Management
- activities
- activityParticipants

### System Management
- notifications

## 4. User Roles

The system supports five roles:

- admin
- teacher
- student
- parent
- activityCoordinator

## 5. Important Relationships

- A user can have one role.
- A student belongs to a class and section.
- A parent can have multiple linked students.
- A student can have multiple linked parents.
- A teacher can have multiple class and subject assignments.
- A class can contain multiple students.
- A subject can be assigned to multiple teachers.
- A student can have multiple attendance records.
- A student can receive multiple homework assignments.
- A student can have multiple examination results.

## 6. Security Rules

- Only authorized users can access protected resources.
- Parents can access only their linked children's information.
- Teachers can manage only their assigned classes and subjects.
- Students can access only their own academic information.
- Admins can manage the school system according to their permissions.
- Authorization must be enforced on the backend.

## 7. Database Validation

MongoDB JSON Schema Validation will be used
for important collections.

Zod will validate incoming API requests.

## 8. Indexing Strategy

Indexes will be created for frequently queried fields.

Unique indexes will be used where necessary,
such as user email and attendance records.

## 9. Future Considerations

- Academic year management
- Student promotion
- Notification management
- Attendance reports
- Academic analytics
