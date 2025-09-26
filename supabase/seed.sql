-- -------------------------------------------------------------
-- Clean up old data for a fresh start (Best practice)
-- -------------------------------------------------------------
TRUNCATE TABLE public.attendance RESTART IDENTITY CASCADE;
TRUNCATE TABLE public.timetable RESTART IDENTITY CASCADE;
TRUNCATE TABLE public.students RESTART IDENTITY CASCADE;
TRUNCATE TABLE public.subjects RESTART IDENTITY CASCADE;

-- -------------------------------------------------------------
-- INSERT REFERENCE DATA
-- -------------------------------------------------------------

INSERT INTO public.subjects (subject_code, subject_name, credits, course, semester) VALUES
('LAW101', 'Military Law & Ethics', 4, 'LLB', 1),
('LAW201', 'Constitutional Law', 4, 'LLB', 2),
('CS301', 'Intro to Cryptography', 3, 'BTech', 3),
('MIL401', 'Strategic Studies', 4, 'Military Studies', 4);

INSERT INTO public.students (student_id, name, email, course, semester, section) VALUES
('S001', 'Alice Johnson', 'alice@alc.edu', 'LLB', 1, 'A'),
('S002', 'Bob Smith', 'bob@alc.edu', 'LLB', 1, 'A'),
('S003', 'Charlie Brown', 'charlie@alc.edu', 'LLB', 2, 'B'),
('S004', 'David Wilson', 'david@alc.edu', 'BTech', 3, 'A'),
('S005', 'Eva Green', 'eva@alc.edu', 'Military Studies', 4, 'B');

-- NOTE: 'practical' is used here to match your migration's class_type enum.
INSERT INTO public.timetable (subject_id, day_of_week, start_time, end_time, class_type, room_number, course, semester, section) VALUES
((SELECT id FROM public.subjects WHERE subject_code = 'LAW101' LIMIT 1), 1, '09:00', '10:30', 'lecture', 'LH-1', 'LLB', 1, 'A'),
((SELECT id FROM public.subjects WHERE subject_code = 'LAW201' LIMIT 1), 1, '11:00', '12:30', 'lecture', 'LH-2', 'LLB', 2, 'B'),
((SELECT id FROM public.subjects WHERE subject_code = 'CS301' LIMIT 1), 1, '14:00', '15:30', 'practical', 'COMP-3', 'BTech', 3, 'A');

-- -------------------------------------------------------------
-- INSERT SAMPLE ATTENDANCE DATA (FIXED DATE: 2025-09-25)
-- -------------------------------------------------------------

-- LAW101 Class Records (2 students)
INSERT INTO public.attendance (student_id, subject_id, timetable_id, attendance_date, status, marked_by)
VALUES 
(
    (SELECT id FROM public.students WHERE student_id = 'S001' LIMIT 1),
    (SELECT id FROM public.subjects WHERE subject_code = 'LAW101' LIMIT 1),
    (SELECT id FROM public.timetable WHERE subject_id = (SELECT id FROM public.subjects WHERE subject_code = 'LAW101' LIMIT 1) LIMIT 1),
    '2025-09-25'::date,
    'present',
    'Instructor X'
),
(
    (SELECT id FROM public.students WHERE student_id = 'S002' LIMIT 1),
    (SELECT id FROM public.subjects WHERE subject_code = 'LAW101' LIMIT 1),
    (SELECT id FROM public.timetable WHERE subject_id = (SELECT id FROM public.subjects WHERE subject_code = 'LAW101' LIMIT 1) LIMIT 1),
    '2025-09-25'::date,
    'absent',
    'Instructor X'
);

-- LAW201 Class Records (2 students)
INSERT INTO public.attendance (student_id, subject_id, timetable_id, attendance_date, status, marked_by)
VALUES 
(
    (SELECT id FROM public.students WHERE student_id = 'S003' LIMIT 1),
    (SELECT id FROM public.subjects WHERE subject_code = 'LAW201' LIMIT 1),
    (SELECT id FROM public.timetable WHERE subject_id = (SELECT id FROM public.subjects WHERE subject_code = 'LAW201' LIMIT 1) LIMIT 1),
    '2025-09-25'::date,
    'present',
    'Instructor Y'
),
(
    (SELECT id FROM public.students WHERE student_id = 'S001' LIMIT 1),
    (SELECT id FROM public.subjects WHERE subject_code = 'LAW201' LIMIT 1),
    (SELECT id FROM public.timetable WHERE subject_id = (SELECT id FROM public.subjects WHERE subject_code = 'LAW201' LIMIT 1) LIMIT 1),
    '2025-09-25'::date,
    'late',
    'Instructor Y'
);


-- CS301 Class Records (1 student)
INSERT INTO public.attendance (student_id, subject_id, timetable_id, attendance_date, status, marked_by)
VALUES 
(
    (SELECT id FROM public.students WHERE student_id = 'S004' LIMIT 1),
    (SELECT id FROM public.subjects WHERE subject_code = 'CS301' LIMIT 1),
    (SELECT id FROM public.timetable WHERE subject_id = (SELECT id FROM public.subjects WHERE subject_code = 'CS301' LIMIT 1) LIMIT 1),
    '2025-09-25'::date,
    'present',
    'Instructor Z'
);