import { useState, useEffect } from "react";
import { Calendar, Download, Filter, BarChart3, TrendingUp, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

// --- INTERFACES ---

interface AttendanceReport {
  student_id: string;
  student_name: string;
  subject_code: string;
  subject_name: string;
  total_classes: number;
  present_count: number;
  absent_count: number;
  late_count: number;
  attendance_percentage: number;
}

interface SubjectReport {
  subject_code: string;
  subject_name: string;
  total_students: number;
  present_today: number;
  absent_today: number;
  late_today: number;
  average_attendance: number;
}

// --- DATE INITIALIZATION ---

// Helper to format date as YYYY-MM-DD
const formatDate = (date: Date) => date.toISOString().split('T')[0];

// *** FIX START: INITIAL END DATE IS NOW THE REAL CURRENT DATE ***
const TODAY_DATE = formatDate(new Date());

// Function to calculate a date 30 days ago from the CURRENT DATE
const calculateOneMonthAgo = () => {
  const date = new Date();
  date.setDate(date.getDate() - 30);
  return formatDate(date);
};

const INITIAL_END_DATE = TODAY_DATE; // Default end date is always today
const INITIAL_START_DATE = calculateOneMonthAgo(); // Default start date is 30 days ago
// *** FIX END ***

// --- REACT COMPONENT ---

export default function Reports() {
  const [attendanceReports, setAttendanceReports] = useState<AttendanceReport[]>([]);
  const [subjectReports, setSubjectReports] = useState<SubjectReport[]>([]);
  
  // Initialize state with the corrected constants
  const [startDate, setStartDate] = useState(INITIAL_START_DATE);
  const [endDate, setEndDate] = useState(INITIAL_END_DATE);
  
  const [selectedSubject, setSelectedSubject] = useState('');
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  // Fetch reports on initial load and when date/subject filters change
  useEffect(() => {
    fetchReports();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startDate, endDate, selectedSubject]);

  const fetchReports = async () => {
    try {
      setLoading(true);

      // --- 1. Fetch student attendance reports (Range: startDate to endDate) ---
      const { data: basicData, error: basicError } = await supabase
        .from('attendance')
        .select(`
            *,
            students (student_id, name),
            subjects (subject_code, subject_name)
          `)
        .gte('attendance_date', startDate)
        .lte('attendance_date', endDate)
        .ilike('subjects.subject_code', selectedSubject ? `%${selectedSubject}%` : '%');


      if (basicError) throw basicError;

      const processedData = processAttendanceData(basicData || []);
      setAttendanceReports(processedData);

      // --- 2. Fetch subject reports (Exact Date: endDate) ---
      // This query will now use the current date from the state
      console.log("Querying Subject Report for Date:", endDate); 
      
      const { data: basicSubjectData, error: basicSubjectError } = await supabase
        .from('attendance')
        .select(`
            *,
            subjects!inner (subject_code, subject_name) 
          `)
        .eq('attendance_date', endDate); 

      if (basicSubjectError) throw basicSubjectError;

      const processedSubjectData = processSubjectData(basicSubjectData || []);
      setSubjectReports(processedSubjectData);


    } catch (error) {
      console.error('Error fetching reports:', error);
      toast({
        title: "Error",
        description: "Failed to fetch reports",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // --- DATA PROCESSING LOGIC (Process Subject Data made robust) ---

  const processAttendanceData = (data: any[]): AttendanceReport[] => {
    const grouped = data.reduce((acc, record) => {
      const key = `${record.student_id}-${record.subject_id}`;

      if (!record.students || !record.subjects) return acc;

      if (!acc[key]) {
        acc[key] = {
          student_id: record.students.student_id,
          student_name: record.students.name,
          subject_code: record.subjects.subject_code,
          subject_name: record.subjects.subject_name,
          total_classes: 0,
          present_count: 0,
          absent_count: 0,
          late_count: 0,
          attendance_percentage: 0
        };
      }

      acc[key].total_classes += 1;
      if (record.status === 'present') acc[key].present_count += 1;
      else if (record.status === 'absent') acc[key].absent_count += 1;
      else if (record.status === 'late') acc[key].late_count += 1;

      // Calculate percentage based on (Present + Late) / Total Classes
      acc[key].attendance_percentage = acc[key].total_classes > 0
        ? ((acc[key].present_count + acc[key].late_count) / acc[key].total_classes) * 100
        : 0;

      return acc;
    }, {});

    return Object.values(grouped);
  };

  const processSubjectData = (data: any[]): SubjectReport[] => {
    const grouped = data.reduce((acc, record) => {
      // Safely access subject information
      const subjectCode = record.subjects?.subject_code;
      const subjectName = record.subjects?.subject_name;

      // Ensure subject data exists before processing
      if (!subjectCode || !subjectName) return acc;

      if (!acc[subjectCode]) {
        acc[subjectCode] = {
          subject_code: subjectCode,
          subject_name: subjectName,
          total_students: 0,
          present_today: 0,
          absent_today: 0,
          late_today: 0,
          average_attendance: 0
        };
      }

      // Count the number of student records for this subject today
      acc[subjectCode].total_students += 1;
      if (record.status === 'present') acc[subjectCode].present_today += 1;
      else if (record.status === 'absent') acc[subjectCode].absent_today += 1;
      else if (record.status === 'late') acc[subjectCode].late_today += 1;

      // Calculate percentage based on (Present + Late) / Total Students (Records)
      acc[subjectCode].average_attendance = acc[subjectCode].total_students > 0
        ? ((acc[subjectCode].present_today + acc[subjectCode].late_today) / acc[subjectCode].total_students) * 100
        : 0;

      return acc;
    }, {});

    return Object.values(grouped);
  };

  // --- EXPORT LOGIC ---

  const exportReport = (type: string) => {
    const data = type === 'student' ? attendanceReports : subjectReports;
    const csv = convertToCSV(data);
    downloadCSV(csv, `${type}_attendance_report_${new Date().toISOString().split('T')[0]}.csv`);
  };

  const convertToCSV = (data: any[]) => {
    if (data.length === 0) return '';

    // Simple implementation for demonstration
    const headers = Object.keys(data[0]).join(',');
    const rows = data.map(row => Object.values(row).join(','));
    return [headers, ...rows].join('\n');
  };

  const downloadCSV = (csv: string, filename: string) => {
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  // --- STATS CALCULATION ---

  const totalClasses = attendanceReports.reduce((sum, r) => sum + r.total_classes, 0);
  const totalPresent = attendanceReports.reduce((sum, r) => sum + r.present_count, 0);
  const totalLate = attendanceReports.reduce((sum, r) => sum + r.late_count, 0);
  const totalAbsent = attendanceReports.reduce((sum, r) => sum + r.absent_count, 0);
  const overallAttendance = totalClasses > 0 ? ((totalPresent + totalLate) / totalClasses) * 100 : 0;

  // Calculate days range dynamically
  const start = new Date(startDate);
  const end = new Date(endDate);
  const diffTime = Math.abs(end.getTime() - start.getTime());
  const daysRange = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;


  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading reports...</p>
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
          <h1 className="text-3xl font-bold text-foreground">Attendance Reports</h1>
          <p className="text-muted-foreground mt-2">
            Detailed attendance analysis and insights
          </p>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Report Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">Start Date</label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">End Date</label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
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
                {/* Populate from all available subjects in the report data for filtering */}
                {Array.from(new Set(attendanceReports.map(r => r.subject_code))).map((code) => {
                  const subject = attendanceReports.find(r => r.subject_code === code);
                  return (
                    <option key={code} value={code}>
                      {code} - {subject?.subject_name || 'N/A'}
                    </option>
                  );
                })}
              </select>
            </div>
            <div className="flex items-end">
              <Button onClick={fetchReports} className="academic-button w-full">
                Generate Report
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                <Users className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{totalPresent + totalLate + totalAbsent}</p>
                <p className="text-muted-foreground text-sm">Total Records Marked</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-success/10 flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-success" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">
                  {overallAttendance.toFixed(1)}%
                </p>
                <p className="text-muted-foreground text-sm">Overall Attendance</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-warning/10 flex items-center justify-center">
                <BarChart3 className="w-6 h-6 text-warning" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{subjectReports.length}</p>
                <p className="text-muted-foreground text-sm">Subjects Active Today</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-info/10 flex items-center justify-center">
                <Calendar className="w-6 h-6 text-info" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{daysRange}</p>
                <p className="text-muted-foreground text-sm">Days Range</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Reports Tabs */}
      <Tabs defaultValue="student-wise" className="space-y-6">
        <TabsList>
          <TabsTrigger value="student-wise">Student-wise Reports</TabsTrigger>
          <TabsTrigger value="subject-wise">Subject-wise Reports</TabsTrigger>
          <TabsTrigger value="date-wise">Date-wise Analysis</TabsTrigger>
        </TabsList>

        <TabsContent value="student-wise" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Student Attendance Report</CardTitle>
                <Button onClick={() => exportReport('student')} variant="outline" className="gap-2">
                  <Download className="w-4 h-4" />
                  Export CSV
                </Button>
              </div>
              <CardDescription>
                Individual student attendance summary from {startDate} to {endDate}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student ID</TableHead>
                    <TableHead>Student Name</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead>Total Classes</TableHead>
                    <TableHead>Present</TableHead>
                    <TableHead>Late</TableHead>
                    <TableHead>Absent</TableHead>
                    <TableHead>Attendance %</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {attendanceReports.map((report, index) => (
                    <TableRow key={index}>
                      <TableCell className="font-medium">{report.student_id}</TableCell>
                      <TableCell>{report.student_name}</TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{report.subject_code}</p>
                          <p className="text-sm text-muted-foreground">{report.subject_name}</p>
                        </div>
                      </TableCell>
                      <TableCell>{report.total_classes}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="bg-success/10 text-success border-success">
                          {report.present_count}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="bg-warning/10 text-warning border-warning">
                          {report.late_count}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive">
                          {report.absent_count}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={report.attendance_percentage >= 75 ? "default" : "destructive"}
                          className={report.attendance_percentage >= 75 ? "bg-success text-white" : ""}
                        >
                          {report.attendance_percentage.toFixed(1)}%
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {attendanceReports.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">No student records found for the selected date range and filter.</div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="subject-wise" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Subject Attendance Report</CardTitle>
                <Button onClick={() => exportReport('subject')} variant="outline" className="gap-2">
                  <Download className="w-4 h-4" />
                  Export CSV
                </Button>
              </div>
              <CardDescription>
                Subject-wise attendance summary for {endDate}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Subject Code</TableHead>
                    <TableHead>Subject Name</TableHead>
                    <TableHead>Total Students</TableHead>
                    <TableHead>Present Today</TableHead>
                    <TableHead>Late Today</TableHead>
                    <TableHead>Absent Today</TableHead>
                    <TableHead>Attendance %</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {subjectReports.map((report, index) => (
                    <TableRow key={index}>
                      <TableCell className="font-medium">{report.subject_code}</TableCell>
                      <TableCell>{report.subject_name}</TableCell>
                      <TableCell>{report.total_students}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="bg-success/10 text-success border-success">
                          {report.present_today}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="bg-warning/10 text-warning border-warning">
                          {report.late_today}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive">
                          {report.absent_today}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={report.average_attendance >= 75 ? "default" : "destructive"}
                          className={report.average_attendance >= 75 ? "bg-success text-white" : ""}
                        >
                          {report.average_attendance.toFixed(1)}%
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {subjectReports.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">No class attendance was recorded for {endDate}.</div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="date-wise" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Date-wise Analysis</CardTitle>
              <CardDescription>
                Attendance trends and patterns over time
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12">
                <BarChart3 className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                <p className="text-lg font-medium text-foreground">Coming Soon</p>
                <p className="text-muted-foreground">
                  Advanced date-wise analytics and charts will be available in the next update.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}