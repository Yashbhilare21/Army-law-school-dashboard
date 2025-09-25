-- Create enum for attendance status
CREATE TYPE public.attendance_status AS ENUM ('present', 'absent', 'late');

-- Create enum for class types
CREATE TYPE public.class_type AS ENUM ('lecture', 'practical', 'tutorial', 'exam');

-- Create students table
CREATE TABLE public.students (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    student_id VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE,
    phone VARCHAR(20),
    course VARCHAR(100),
    semester INTEGER,
    section VARCHAR(10),
    enrollment_date DATE DEFAULT CURRENT_DATE,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create subjects table
CREATE TABLE public.subjects (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    subject_code VARCHAR(20) UNIQUE NOT NULL,
    subject_name VARCHAR(255) NOT NULL,
    credits INTEGER DEFAULT 1,
    course VARCHAR(100),
    semester INTEGER,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create timetable table
CREATE TABLE public.timetable (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    subject_id UUID REFERENCES public.subjects(id) ON DELETE CASCADE,
    day_of_week INTEGER CHECK (day_of_week >= 0 AND day_of_week <= 6), -- 0=Sunday, 6=Saturday
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    class_type public.class_type DEFAULT 'lecture',
    room_number VARCHAR(50),
    course VARCHAR(100),
    semester INTEGER,
    section VARCHAR(10),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create attendance table
CREATE TABLE public.attendance (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    student_id UUID REFERENCES public.students(id) ON DELETE CASCADE,
    subject_id UUID REFERENCES public.subjects(id) ON DELETE CASCADE,
    timetable_id UUID REFERENCES public.timetable(id) ON DELETE CASCADE,
    attendance_date DATE NOT NULL,
    status public.attendance_status NOT NULL,
    marked_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    marked_by VARCHAR(255),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(student_id, subject_id, attendance_date)
);

-- Enable Row Level Security
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timetable ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;

-- Create policies for public access (since this is an admin system)
CREATE POLICY "Allow all operations on students" ON public.students FOR ALL USING (true);
CREATE POLICY "Allow all operations on subjects" ON public.subjects FOR ALL USING (true);
CREATE POLICY "Allow all operations on timetable" ON public.timetable FOR ALL USING (true);
CREATE POLICY "Allow all operations on attendance" ON public.attendance FOR ALL USING (true);

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create triggers for automatic timestamp updates
CREATE TRIGGER update_students_updated_at
    BEFORE UPDATE ON public.students
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_subjects_updated_at
    BEFORE UPDATE ON public.subjects
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_timetable_updated_at
    BEFORE UPDATE ON public.timetable
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_attendance_updated_at
    BEFORE UPDATE ON public.attendance
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- Insert sample data
INSERT INTO public.subjects (subject_code, subject_name, credits, course, semester) VALUES
('LAW101', 'Constitutional Law', 4, 'LLB', 1),
('LAW102', 'Criminal Law', 4, 'LLB', 1),
('LAW103', 'Contract Law', 3, 'LLB', 1),
('LAW201', 'Administrative Law', 4, 'LLB', 2),
('LAW202', 'Corporate Law', 3, 'LLB', 2),
('MIL101', 'Military History', 3, 'Military Studies', 1),
('MIL102', 'Strategy and Tactics', 4, 'Military Studies', 1);

INSERT INTO public.students (student_id, name, email, course, semester, section) VALUES
('ALC001', 'Cadet John Smith', 'john.smith@armylaw.edu', 'LLB', 1, 'A'),
('ALC002', 'Cadet Sarah Johnson', 'sarah.johnson@armylaw.edu', 'LLB', 1, 'A'),
('ALC003', 'Cadet Michael Brown', 'michael.brown@armylaw.edu', 'LLB', 2, 'B'),
('ALC004', 'Cadet Emily Davis', 'emily.davis@armylaw.edu', 'Military Studies', 1, 'A'),
('ALC005', 'Cadet Robert Wilson', 'robert.wilson@armylaw.edu', 'LLB', 1, 'B');

INSERT INTO public.timetable (subject_id, day_of_week, start_time, end_time, class_type, room_number, course, semester, section) VALUES
((SELECT id FROM public.subjects WHERE subject_code = 'LAW101'), 1, '09:00', '10:30', 'lecture', 'LH-1', 'LLB', 1, 'A'),
((SELECT id FROM public.subjects WHERE subject_code = 'LAW102'), 1, '11:00', '12:30', 'lecture', 'LH-2', 'LLB', 1, 'A'),
((SELECT id FROM public.subjects WHERE subject_code = 'LAW103'), 2, '09:00', '10:30', 'lecture', 'LH-1', 'LLB', 1, 'A'),
((SELECT id FROM public.subjects WHERE subject_code = 'LAW201'), 3, '14:00', '15:30', 'lecture', 'LH-3', 'LLB', 2, 'B'),
((SELECT id FROM public.subjects WHERE subject_code = 'MIL101'), 4, '10:00', '11:30', 'lecture', 'MH-1', 'Military Studies', 1, 'A');