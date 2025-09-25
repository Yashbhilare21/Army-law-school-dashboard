-- ***************************************************************
-- BULK DATA INSERTION SCRIPT (30 Students, 15 Timetable, 100 Attendance)
-- This script APPENDS new data to the existing tables.
-- ***************************************************************

-- 1. INSERT 30 NEW STUDENTS (Starting from ALC013)

INSERT INTO public.students (student_id, name, email, course, semester, section)
SELECT
    'ALC' || LPAD((row_number() over () + 12)::text, 3, '0') AS student_id,
    'Cadet ' || chr(65 + (RANDOM() * 25)::int) || chr(97 + (RANDOM() * 25)::int) || chr(97 + (RANDOM() * 25)::int) || ' ' || chr(65 + (RANDOM() * 25)::int) || chr(97 + (RANDOM() * 25)::int) || 'son' AS name,
    'cadet' || (row_number() over () + 12)::text || '@armylaw.edu' AS email,
    CASE
        WHEN (row_number() over ()) % 3 = 0 THEN 'Military Studies'
        ELSE 'LLB'
    END AS course,
    CASE
        WHEN (row_number() over ()) % 3 = 0 THEN 1
        WHEN (row_number() over ()) % 3 = 1 THEN 1
        ELSE 2
    END AS semester,
    CASE
        WHEN (row_number() over ()) % 4 = 0 THEN 'A'
        WHEN (row_number() over ()) % 4 = 1 THEN 'B'
        WHEN (row_number() over ()) % 4 = 2 THEN 'C'
        ELSE 'D' -- Introducing a new section D for LLB
    END AS section
FROM generate_series(1, 30); -- Generates 30 rows


-- 2. INSERT 15 NEW TIMETABLE SLOTS

WITH s_subjects AS (
    -- Retrieve IDs of all existing subjects
    SELECT id, subject_code, course, semester FROM public.subjects
)
INSERT INTO public.timetable (subject_id, day_of_week, start_time, end_time, class_type, room_number, course, semester, section)
SELECT * FROM (
    -- Batch 1: Lectures
    SELECT s.id, 5, '10:00', '11:30', 'lecture'::public.class_type, 'LH-4', s.course, s.semester, 'A' FROM s_subjects s WHERE s.subject_code = 'LAW202' -- Corporate Law Lecture A
    UNION ALL
    SELECT s.id, 5, '10:00', '11:30', 'lecture'::public.class_type, 'LH-4', s.course, s.semester, 'B' FROM s_subjects s WHERE s.subject_code = 'LAW202' -- Corporate Law Lecture B
    UNION ALL
    SELECT s.id, 1, '14:00', '16:00', 'lecture'::public.class_type, 'MH-2', s.course, s.semester, 'C' FROM s_subjects s WHERE s.subject_code = 'MIL201' -- Advanced Counter-Insurgency Lecture C

    -- Batch 2: Practicals/Tutorials
    UNION ALL
    SELECT s.id, 2, '14:00', '16:00', 'practical'::public.class_type, 'Moot Court 2', s.course, s.semester, 'B' FROM s_subjects s WHERE s.subject_code = 'LAW101' -- LAW101 Practical B
    UNION ALL
    SELECT s.id, 3, '11:00', '12:00', 'tutorial'::public.class_type, 'LH-5', s.course, s.semester, 'A' FROM s_subjects s WHERE s.subject_code = 'LAW103' -- Contract Law Tutorial A
    UNION ALL
    SELECT s.id, 3, '11:00', '12:00', 'tutorial'::public.class_type, 'LH-6', s.course, s.semester, 'B' FROM s_subjects s WHERE s.subject_code = 'LAW103' -- Contract Law Tutorial B
    UNION ALL
    SELECT s.id, 4, '14:00', '16:00', 'practical'::public.class_type, 'Field Ops', s.course, s.semester, 'A' FROM s_subjects s WHERE s.subject_code = 'MIL102' -- Strategy & Tactics Practical A
    UNION ALL
    SELECT s.id, 4, '14:00', '16:00', 'practical'::public.class_type, 'Field Ops', s.course, s.semester, 'C' FROM s_subjects s WHERE s.subject_code = 'MIL102' -- Strategy & Tactics Practical C
    UNION ALL
    SELECT s.id, 5, '15:00', '16:30', 'tutorial'::public.class_type, 'MH-3', s.course, s.semester, 'A' FROM s_subjects s WHERE s.subject_code = 'MIL101' -- Military History Tutorial A

    -- Batch 3: Exams
    UNION ALL
    SELECT s.id, 6, '09:00', '12:00', 'exam'::public.class_type, 'Exam Hall C', s.course, s.semester, 'B' FROM s_subjects s WHERE s.subject_code = 'LAW102' -- Criminal Law Exam B
    UNION ALL
    SELECT s.id, 6, '13:00', '16:00', 'exam'::public.class_type, 'Exam Hall D', s.course, s.semester, 'A' FROM s_subjects s WHERE s.subject_code = 'LAW202' -- Corporate Law Exam A
    UNION ALL
    SELECT s.id, 6, '13:00', '16:00', 'exam'::public.class_type, 'Exam Hall E', s.course, s.semester, 'B' FROM s_subjects s WHERE s.subject_code = 'LAW202' -- Corporate Law Exam B

    -- Batch 4: For new Section D
    UNION ALL
    SELECT s.id, 1, '09:00', '10:30', 'lecture'::public.class_type, 'LH-7', s.course, s.semester, 'D' FROM s_subjects s WHERE s.subject_code = 'LAW101' -- LAW101 Lecture D
    UNION ALL
    SELECT s.id, 1, '11:00', '12:30', 'lecture'::public.class_type, 'LH-8', s.course, s.semester, 'D' FROM s_subjects s WHERE s.subject_code = 'LAW102' -- LAW102 Lecture D
    UNION ALL
    SELECT s.id, 2, '09:00', '10:30', 'lecture'::public.class_type, 'LH-7', s.course, s.semester, 'D' FROM s_subjects s WHERE s.subject_code = 'LAW103' -- LAW103 Lecture D
) AS new_slots;


-- 3. INSERT 100 NEW ATTENDANCE RECORDS

-- Use a cross join to generate combinations of students, timetable slots, and dates
WITH s_students AS (
    SELECT id, student_id, course, semester, section FROM public.students
    WHERE student_id LIKE 'ALC%' -- Target all students
),
s_timetable AS (
    -- Target only non-exam timetable slots
    SELECT tt.id, tt.subject_id, tt.course, tt.semester, tt.section, tt.class_type
    FROM public.timetable tt
    WHERE tt.class_type <> 'exam'
),
student_timetable_map AS (
    -- Map students to their relevant timetable slots
    SELECT
        stu.id AS student_id,
        tt.id AS timetable_id,
        tt.subject_id
    FROM s_students stu
    JOIN s_timetable tt ON stu.course = tt.course AND stu.semester = tt.semester AND stu.section = tt.section
    -- Limit the number of mapped combinations to control the final record count
    LIMIT 20
)
INSERT INTO public.attendance (student_id, subject_id, timetable_id, attendance_date, status, marked_by)
SELECT
    m.student_id,
    m.subject_id,
    m.timetable_id,
    -- Generate dates across four weeks in October 2025
    '2025-10-01'::date + (series.i / 5)::int AS attendance_date,
    CASE (RANDOM() * 10)::int
        WHEN 0 THEN 'absent'::public.attendance_status  -- ~10% absent
        WHEN 1 THEN 'late'::public.attendance_status    -- ~10% late
        ELSE 'present'::public.attendance_status        -- ~80% present
    END AS status,
    'AutoGen Instructor' AS marked_by
FROM student_timetable_map m
CROSS JOIN generate_series(1, 100) AS series(i) -- Creates 20 mapped combinations * 5 distinct dates = 100 records
WHERE (series.i % 5 = 0) -- Select only 5 dates for each mapped student-timetable pair
LIMIT 100;

-- Final confirmation message
SELECT 
    (SELECT COUNT(id) FROM public.students WHERE student_id NOT LIKE 'ALC00%' AND student_id NOT IN ('ALC010','ALC011','ALC012')) AS new_students_count,
    (SELECT COUNT(id) FROM public.timetable WHERE created_at > (now() - interval '1 second')) AS new_timetable_count, -- Approximate count of new timetable slots
    (SELECT COUNT(id) FROM public.attendance WHERE created_at > (now() - interval '1 second')) AS new_attendance_count, -- Approximate count of new attendance records
    'Bulk data insertion complete.' AS Status;