import { useState, useEffect } from "react";
import { Calendar, Download, Search, Filter, Check, X, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Student {
  id: string;
  student_id: string;
  name: string;
  course: string;
  semester: number;
  section: string;
}

interface Subject {
  id: string;
  subject_code: string;
  subject_name: string;
  course: string;
  semester: number;
}

interface AttendanceRecord {
  id: string;
  student_id: string;
  subject_id: string;
  attendance_date: string;
  status: 'present' | 'absent' | 'late';
  students: Student;
  subjects: Subject;
}

export default function Attendance() {
  const [students, setStudents] = useState<Student[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      // Fetch students
      const { data: studentsData, error: studentsError } = await supabase
        .from('students')
        .select('*')
        .eq('is_active', true);

      if (studentsError) throw studentsError;

      // Fetch subjects
      const { data: subjectsData, error: subjectsError } = await supabase
        .from('subjects')
        .select('*')
        .eq('is_active', true);

      if (subjectsError) throw subjectsError;

      // Fetch attendance for selected date
      const { data: attendanceData, error: attendanceError } = await supabase
        .from('attendance')
        .select(`
          *,
          students (id, student_id, name, course, semester, section),
          subjects (id, subject_code, subject_name, course, semester)
        `)
        .eq('attendance_date', selectedDate);

      if (attendanceError) throw attendanceError;

      setStudents(studentsData || []);
      setSubjects(subjectsData || []);
      setAttendance(attendanceData || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast({
        title: "Error",
        description: "Failed to fetch data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const markAttendance = async (studentId: string, subjectId: string, status: 'present' | 'absent' | 'late') => {
    try {
      const { error } = await supabase
        .from('attendance')
        .upsert({
          student_id: studentId,
          subject_id: subjectId,
          attendance_date: selectedDate,
          status: status,
          marked_by: 'admin'
        });

      if (error) throw error;

      toast({
        title: "Success",
        description: "Attendance marked successfully",
      });

      fetchData(); // Refresh data
    } catch (error) {
      console.error('Error marking attendance:', error);
      toast({
        title: "Error",
        description: "Failed to mark attendance",
        variant: "destructive",
      });
    }
  };

  const getAttendanceStatus = (studentId: string, subjectId: string) => {
    const record = attendance.find(a => a.student_id === studentId && a.subject_id === subjectId);
    return record?.status || null;
  };

  const filteredStudents = selectedSubject 
    ? students.filter(s => {
        const subject = subjects.find(sub => sub.id === selectedSubject);
        return subject && s.course === subject.course && s.semester === subject.semester;
      })
    : students;

  const filteredSubjects = subjects.filter(s => 
    selectedSubject === '' || s.id === selectedSubject
  );

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading attendance data...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Attendance Management</h1>
          <p className="text-muted-foreground mt-2">
            Mark and track student attendance by date and subject
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="gap-2">
            <Download className="w-4 h-4" />
            Export
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="academic-card p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="text-sm font-medium text-foreground mb-2 block">Date</label>
            <Input
              type="date"
              value={selectedDate}
              onChange={(e) => {
                setSelectedDate(e.target.value);
                setTimeout(fetchData, 100);
              }}
            />
          </div>
          <div>
            <label className="text-sm font-medium text-foreground mb-2 block">Subject</label>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground"
            >
              <option value="">All Subjects</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.subject_code} - {subject.subject_name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <Button onClick={fetchData} className="academic-button gap-2">
              <Filter className="w-4 h-4" />
              Apply Filters
            </Button>
          </div>
        </div>
      </div>

      {/* Attendance Marking */}
      <Tabs defaultValue="quick-mark" className="space-y-6">
        <TabsList>
          <TabsTrigger value="quick-mark">Quick Mark</TabsTrigger>
          <TabsTrigger value="subject-wise">Subject Wise</TabsTrigger>
        </TabsList>

        <TabsContent value="quick-mark" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredSubjects.map((subject) => (
              <Card key={subject.id}>
                <CardHeader>
                  <CardTitle className="text-lg">
                    {subject.subject_code} - {subject.subject_name}
                  </CardTitle>
                  <CardDescription>
                    {subject.course} - Semester {subject.semester}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {filteredStudents
                      .filter(s => s.course === subject.course && s.semester === subject.semester)
                      .map((student) => {
                        const status = getAttendanceStatus(student.id, subject.id);
                        return (
                          <div key={student.id} className="flex items-center justify-between p-3 border border-border rounded-lg">
                            <div>
                              <p className="font-medium text-foreground">{student.name}</p>
                              <p className="text-sm text-muted-foreground">ID: {student.student_id}</p>
                            </div>
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant={status === 'present' ? 'default' : 'outline'}
                                onClick={() => markAttendance(student.id, subject.id, 'present')}
                                className="gap-1"
                              >
                                <Check className="w-3 h-3" />
                                P
                              </Button>
                              <Button
                                size="sm"
                                variant={status === 'late' ? 'default' : 'outline'}
                                onClick={() => markAttendance(student.id, subject.id, 'late')}
                                className="gap-1"
                              >
                                <Clock className="w-3 h-3" />
                                L
                              </Button>
                              <Button
                                size="sm"
                                variant={status === 'absent' ? 'destructive' : 'outline'}
                                onClick={() => markAttendance(student.id, subject.id, 'absent')}
                                className="gap-1"
                              >
                                <X className="w-3 h-3" />
                                A
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="subject-wise" className="space-y-6">
          {filteredSubjects.map((subject) => (
            <Card key={subject.id}>
              <CardHeader>
                <CardTitle>{subject.subject_code} - {subject.subject_name}</CardTitle>
                <CardDescription>Date: {selectedDate}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredStudents
                    .filter(s => s.course === subject.course && s.semester === subject.semester)
                    .map((student) => {
                      const status = getAttendanceStatus(student.id, subject.id);
                      return (
                        <div key={student.id} className="p-4 border border-border rounded-lg">
                          <div className="mb-3">
                            <p className="font-medium text-foreground">{student.name}</p>
                            <p className="text-sm text-muted-foreground">ID: {student.student_id}</p>
                            <Badge variant="outline" className="mt-1">
                              {student.course} - Sem {student.semester}
                            </Badge>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant={status === 'present' ? 'default' : 'outline'}
                              onClick={() => markAttendance(student.id, subject.id, 'present')}
                              className="flex-1"
                            >
                              Present
                            </Button>
                            <Button
                              size="sm"
                              variant={status === 'late' ? 'default' : 'outline'}
                              onClick={() => markAttendance(student.id, subject.id, 'late')}
                              className="flex-1"
                            >
                              Late
                            </Button>
                            <Button
                              size="sm"
                              variant={status === 'absent' ? 'destructive' : 'outline'}
                              onClick={() => markAttendance(student.id, subject.id, 'absent')}
                              className="flex-1"
                            >
                              Absent
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  );
}