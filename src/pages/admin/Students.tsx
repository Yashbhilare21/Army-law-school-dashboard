import { useState, useEffect } from "react";
import { Search, Filter, Download, Eye, MoreVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Student {
  id: string;
  student_id: string;
  name: string;
  email?: string;
  course: string;
  semester: number;
  section: string;
  is_active: boolean;
}

interface AttendanceRecord {
  student_id: string;
  attendance_date: string;
  status: 'present' | 'absent' | 'late';
}

const currentSchedule = {
  "8:30-9:20": "Law of Crimes - Ms. Anurita Yadav",
  "9:20-10:10": "Family Law - Dr. Hrishikesh Honkalas", 
  "10:30-11:20": "Law of Contract - Dr. Madhushree Joshi",
  "11:20-12:10": "Constitutional Law - Mr. Ajay Tambulkar",
  "12:10-1:00": "Optional Subjects"
};

export default function Students() {
  const [students, setStudents] = useState<Student[]>([]);
  const [todayAttendance, setTodayAttendance] = useState<AttendanceRecord[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedYear, setSelectedYear] = useState("all");
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchStudents();
    fetchTodayAttendance();
  }, []);

  const fetchStudents = async () => {
    try {
      const { data, error } = await supabase
        .from('students')
        .select('*')
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      setStudents(data || []);
    } catch (error) {
      console.error('Error fetching students:', error);
      toast({
        title: "Error",
        description: "Failed to fetch students",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchTodayAttendance = async () => {
    const today = new Date().toISOString().split('T')[0];
    try {
      const { data, error } = await supabase
        .from('attendance')
        .select('student_id, attendance_date, status')
        .eq('attendance_date', today);

      if (error) throw error;
      setTodayAttendance(data || []);
    } catch (error) {
      console.error('Error fetching attendance:', error);
    }
  };

  const filteredStudents = students.filter(student => {
    const matchesSearch = student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         student.student_id.includes(searchTerm);
    const matchesYear = selectedYear === "all" || student.semester.toString() === selectedYear;
    return matchesSearch && matchesYear;
  });

  const getAttendanceStatus = (studentId: string) => {
    const attendance = todayAttendance.find(a => a.student_id === studentId);
    if (!attendance) return { status: "Not Marked", color: "bg-muted" };
    
    switch (attendance.status) {
      case 'present':
        return { status: "Present", color: "bg-success" };
      case 'late':
        return { status: "Late", color: "bg-warning" };
      case 'absent':
        return { status: "Absent", color: "bg-destructive" };
      default:
        return { status: "Not Marked", color: "bg-muted" };
    }
  };

  const getCurrentSubject = () => {
    const now = new Date();
    const currentHour = now.getHours();
    const currentMin = now.getMinutes();
    
    if (currentHour === 8 || (currentHour === 9 && currentMin < 20)) return "Law of Crimes";
    if (currentHour === 9 || (currentHour === 10 && currentMin < 10)) return "Family Law";
    if (currentHour === 10 || (currentHour === 11 && currentMin < 20)) return "Law of Contract";
    if (currentHour === 11 || (currentHour === 12 && currentMin < 10)) return "Constitutional Law";
    if (currentHour === 12) return "Optional Subjects";
    return "Break Time";
  };

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading students...</p>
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
          <h1 className="text-3xl font-bold text-foreground">Student Details</h1>
          <p className="text-muted-foreground mt-2">
            Track student attendance based on timetable and subject schedules
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="gap-2">
            <Download className="w-4 h-4" />
            Export
          </Button>
          <Button className="academic-button gap-2">
            <Filter className="w-4 h-4" />
            Filter
          </Button>
        </div>
      </div>

      {/* Current Schedule Overview */}
      <div className="academic-card p-6">
        <h3 className="text-lg font-semibold text-foreground mb-4">Today's Schedule</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {Object.entries(currentSchedule).map(([time, subject]) => (
            <div key={time} className="p-4 bg-accent/30 rounded-lg text-center">
              <p className="text-sm font-medium text-primary">{time}</p>
              <p className="text-xs text-muted-foreground mt-1">{subject}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Filters and Search */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <Input
            placeholder="Search by name or student ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Tabs value={selectedYear} onValueChange={setSelectedYear}>
          <TabsList>
            <TabsTrigger value="all">All Semesters</TabsTrigger>
            <TabsTrigger value="1">Semester 1</TabsTrigger>
            <TabsTrigger value="2">Semester 2</TabsTrigger>
            <TabsTrigger value="3">Semester 3</TabsTrigger>
            <TabsTrigger value="4">Semester 4</TabsTrigger>
            <TabsTrigger value="5">Semester 5</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Students Table */}
      <div className="academic-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Student ID</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Course</TableHead>
              <TableHead>Semester</TableHead>
              <TableHead>Section</TableHead>
              <TableHead>Today's Status</TableHead>
              <TableHead>Current Subject</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredStudents.map((student) => {
              const attendanceStatus = getAttendanceStatus(student.id);
              const currentSubject = getCurrentSubject();
              
              return (
                <TableRow key={student.id}>
                  <TableCell className="font-medium">{student.student_id}</TableCell>
                  <TableCell>{student.name}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{student.course}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">Semester {student.semester}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{student.section}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge className={`${attendanceStatus.color} text-white`}>
                      {attendanceStatus.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm bg-accent/50 px-2 py-1 rounded">
                      {currentSubject}
                    </span>
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem className="gap-2">
                          <Eye className="w-4 h-4" />
                          View Details
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="academic-card p-4 text-center">
          <p className="text-2xl font-bold text-foreground">{filteredStudents.length}</p>
          <p className="text-muted-foreground text-sm">Total Students</p>
        </div>
        <div className="academic-card p-4 text-center">
          <p className="text-2xl font-bold text-success">
            {filteredStudents.filter(s => {
              const status = getAttendanceStatus(s.id);
              return status.status === "Present";
            }).length}
          </p>
          <p className="text-muted-foreground text-sm">Present Today</p>
        </div>
        <div className="academic-card p-4 text-center">
          <p className="text-2xl font-bold text-warning">
            {filteredStudents.filter(s => {
              const status = getAttendanceStatus(s.id);
              return status.status === "Late";
            }).length}
          </p>
          <p className="text-muted-foreground text-sm">Late Today</p>
        </div>
        <div className="academic-card p-4 text-center">
          <p className="text-2xl font-bold text-destructive">
            {filteredStudents.filter(s => {
              const status = getAttendanceStatus(s.id);
              return status.status === "Absent";
            }).length}
          </p>
          <p className="text-muted-foreground text-sm">Absent Today</p>
        </div>
      </div>
    </div>
  );
}