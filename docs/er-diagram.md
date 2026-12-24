
# School Diary - Entity Relationship Diagram

This diagram represents the database relationships
of the School Diary application.

```mermaid
erDiagram

    USERS ||--o| STUDENTS : has_profile
    USERS ||--o{ PARENT_STUDENTS : parent
    STUDENTS ||--o{ PARENT_STUDENTS : linked_to

    CLASSES ||--o{ SECTIONS : contains
    CLASSES ||--o{ STUDENTS : has
    SECTIONS ||--o{ STUDENTS : contains

    USERS ||--o{ TEACHER_ASSIGNMENTS : assigned
    CLASSES ||--o{ TEACHER_ASSIGNMENTS : includes
    SECTIONS ||--o{ TEACHER_ASSIGNMENTS : includes
    SUBJECTS ||--o{ TEACHER_ASSIGNMENTS : teaches

    USERS ||--o{ DAILY_DIARIES : creates
    CLASSES ||--o{ DAILY_DIARIES : has
    SUBJECTS ||--o{ DAILY_DIARIES : covers

    STUDENTS ||--o{ ATTENDANCE : has
    USERS ||--o{ ATTENDANCE : marks

    STUDENTS ||--o{ LEAVE_APPLICATIONS : submits

    CLASSES ||--o{ HOMEWORK : receives
    SUBJECTS ||--o{ HOMEWORK : belongs_to
    USERS ||--o{ HOMEWORK : creates

    HOMEWORK ||--o{ HOMEWORK_SUBMISSIONS : receives
    STUDENTS ||--o{ HOMEWORK_SUBMISSIONS : submits

    STUDENTS ||--o{ STUDY_PLANS : has

    CLASSES ||--o{ EXAMS : has
    EXAMS ||--o{ RESULTS : contains
    STUDENTS ||--o{ RESULTS : receives

    ACTIVITIES ||--o{ ACTIVITY_PARTICIPANTS : includes
    STUDENTS ||--o{ ACTIVITY_PARTICIPANTS : participates

    USERS ||--o{ NOTIFICATIONS : receives
```
