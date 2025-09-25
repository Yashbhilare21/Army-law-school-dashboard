import { useState, useEffect, useMemo, useCallback } from "react";
import { Calendar, Download, Filter, BarChart3, TrendingUp, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

// =========================================================================
// INTERFACES
// =========================================================================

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

interface DateAnalysis {
  attendance_date: string;
  total_present_late: number;
  total_absent: number;
  total_records: number;
  overall_percentage: number;
}

// =========================================================================
// DATA PROCESSING FUNCTIONS (Client-side Fallbacks)
// =========================================================================

const processAttendanceData = (data: any[]): AttendanceReport[] => {
  const grouped = data.reduce((acc, record) => {
    // Group by student and subject to get per-subject attendance for student
    const key = `${record.students?.student_id || 'N/A'}-${record.subjects?.subject_code || 'N/A'}`;
    if (!acc[key]) {
      acc[key] = {
        student_id: record.students?.student_id || '',
        student_name: record.students?.name || '',
        subject_code: record.subjects?.subject_code || '',
        subject_name: record.subjects?.subject_name || '',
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
    
    acc[key].attendance_percentage = 
      ((acc[key].present_count + acc[key].late_count) / acc[key].total_classes) * 100;
    
    return acc;
  }, {} as Record<string, AttendanceReport>);

  return Object.values(grouped).sort((a, b) => a.student_id.localeCompare(b.student_id));
};

const processSubjectData = (data: any[]): SubjectReport[] => {
  const grouped = data.reduce((acc, record) => {
    // Group by subject to get daily summary
    const key = record.subject_id;
    if (!acc[key]) {
      acc[key] = {
        subject_code: record.subjects?.subject_code || '',
        subject_name: record.subjects?.subject_name || '',
        total_students: 0, // This will be total attendance marks for that subject today
        present_today: 0,
        absent_today: 0,
        late_today: 0,
        average_attendance: 0
      };
    }
    
    acc[key].total_students += 1;
    if (record.status === 'present') acc[key].present_today += 1;
    else if (record.status === 'absent') acc[key].absent_today += 1;
    else if (record.status === 'late') acc[key].late_today += 1;
    
    acc[key].average_attendance = 
      ((acc[key].present_today + acc[key].late_today) / acc[key].total_students) * 100;
    
    return acc;
  }, {} as Record<string, SubjectReport>);

  return Object.values(grouped).sort((a, b) => a.subject_code.localeCompare(b.subject_code));
};

const processDateData = (data: any[]): DateAnalysis[] => {
  const grouped = data.reduce((acc, record) => {
    const key = record.attendance_date; // The unique key is the date

    if (!acc[key]) {
      acc[key] = {
        attendance_date: key,
        total_present_late: 0,
        total_absent: 0,
        total_records: 0,
        overall_percentage: 0
      };
    }

    acc[key].total_records += 1;
    if (record.status === 'present' || record.status === 'late') {
      acc[key].total_present_late += 1;
    } else if (record.status === 'absent') {
      acc[key].total_absent += 1;
    }

    // Calculate percentage after counting all records for the day
    acc[key].overall_percentage = 
      (acc[key].total_present_late / acc[key].total_records) * 100;
    
    return acc;
  }, {} as Record<string, DateAnalysis>);

  // Convert object to array and sort by date
  return Object.values(grouped).sort((a, b) => 
    new Date(a.attendance_date).getTime() - new Date(b.attendance_date).getTime()
  );
};


// =========================================================================
// MAIN COMPONENT
// =========================================================================

export default function Reports() {
  const [attendanceReports, setAttendanceReports] = useState<AttendanceReport[]>([]);
  const [subjectReports, setSubjectReports] = useState<SubjectReport[]>([]);
  const [dateAnalysis, setDateAnalysis] = useState<DateAnalysis[]>([]); // NEW STATE
  const [startDate, setStartDate] = useState(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchReports = useCallback(async () => {
    try {
      setLoading(true);

      let basicAttendanceData: any[] | null = null;
      let attendanceReportsData: AttendanceReport[] | null = null;
      let subjectReportsData: SubjectReport[] | null = null;
      
      // 1. Fetch Student Attendance Reports (Primary data source for all tabs)
      // Check for RPC first
      const { data: attendanceData, error: attendanceError } = await supabase
        .rpc('get_attendance_reports', {
          start_date: startDate,
          end_date: endDate,
          subject_filter: selectedSubject || null
        });

      if (attendanceError) {
        console.warn('RPC function get_attendance_reports not found, using basic query fallback.');
        // Fallback to basic query
        const { data: basicData, error: basicError } = await supabase
          .from('attendance')
          .select(`
            attendance_date, status, student_id, subject_id,
            students (student_id, name),
            subjects (subject_code, subject_name)
          `)
          .gte('attendance_date', startDate)
          .lte('attendance_date', endDate)
          .order('attendance_date', { ascending: true });

        if (basicError) throw basicError;
        
        basicAttendanceData = basicData;
        attendanceReportsData = processAttendanceData(basicData || []);
        
      } else {
        // RPC worked, assume it returned pre-processed data
        attendanceReportsData = attendanceData || [];

        // For date-wise analysis, we still need the raw data if RPC doesn't return it
        const { data: rawData } = await supabase
          .from('attendance')
          .select(`attendance_date, status, student_id, subject_id, students (student_id, name), subjects (subject_code, subject_name)`)
          .gte('attendance_date', startDate)
          .lte('attendance_date', endDate)
          .order('attendance_date', { ascending: true });
        basicAttendanceData = rawData;
      }
      
      setAttendanceReports(attendanceReportsData || []);
      
      // 2. Fetch Subject Reports for the END DATE (Subject-wise tab)
      const { data: subjectData, error: subjectError } = await supabase
        .rpc('get_subject_reports', {
          report_date: endDate
        });

      if (subjectError) {
        console.warn('Subject reports RPC not found, using basic query fallback.');
        // Fallback query (Only for end date)
        const { data: basicSubjectData, error: basicSubjectError } = await supabase
          .from('attendance')
          .select(`
            subject_id, status,
            subjects (subject_code, subject_name)
          `)
          .eq('attendance_date', endDate);

        if (basicSubjectError) throw basicSubjectError;
        
        subjectReportsData = processSubjectData(basicSubjectData || []);
      } else {
        subjectReportsData = subjectData || [];
      }
      
      setSubjectReports(subjectReportsData || []);

      // 3. Process Data for Date-wise Analysis (Relies on the raw data)
      if (basicAttendanceData) {
        setDateAnalysis(processDateData(basicAttendanceData));
      }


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
  }, [startDate, endDate, selectedSubject, toast]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const exportReport = (type: string) => {
    let data;
    let filename;

    if (type === 'student') {
        data = attendanceReports;
        filename = `student_attendance_report_${new Date().toISOString().split('T')[0]}.csv`;
    } else if (type === 'subject') {
        data = subjectReports;
        filename = `subject_attendance_report_${new Date().toISOString().split('T')[0]}.csv`;
    } else if (type === 'date') {
        data = dateAnalysis;
        filename = `date_analysis_report_${new Date().toISOString().split('T')[0]}.csv`;
    } else {
        return;
    }

    const csv = convertToCSV(data);
    downloadCSV(csv, filename);
  };

  const convertToCSV = (data: any[]) => {
    if (data.length === 0) return '';
    
    const headers = Object.keys(data[0]).join(',');
    const rows = data.map(row => Object.values(row).map(value => {
        // Handle values that might contain commas
        const stringValue = String(value);
        return stringValue.includes(',') ? `"${stringValue}"` : stringValue;
    }).join(','));
    
    return [headers, ...rows].join('\n');
  };

  const downloadCSV = (csv: string, filename: string) => {
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const totalAvgAttendance = useMemo(() => {
    if (attendanceReports.length === 0) return 0;
    const totalPercentage = attendanceReports.reduce((acc, r) => acc + r.attendance_percentage, 0);
    return Math.round(totalPercentage / attendanceReports.length);
  }, [attendanceReports]);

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
                {/* Use subjectReports to populate filter dropdown */}
                {subjectReports.map((subject) => (
                  <option key={subject.subject_code} value={subject.subject_code}>
                    {subject.subject_code} - {subject.subject_name}
                  </option>
                ))}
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
                <p className="text-2xl font-bold text-foreground">{attendanceReports.length}</p>
                <p className="text-muted-foreground text-sm">Total Student-Subject Records</p>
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
                  {totalAvgAttendance}%
                </p>
                <p className="text-muted-foreground text-sm">Avg Student Attendance</p>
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
                <p className="text-muted-foreground text-sm">Active Subjects Today</p>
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
                <p className="text-2xl font-bold text-foreground">
                  {Math.max(0, Math.ceil((new Date(endDate).getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24)) + 1)}
                </p>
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

        {/* ======================================= */}
        {/* STUDENT-WISE REPORTS TAB */}
        {/* ======================================= */}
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
            </CardContent>
          </Card>
        </TabsContent>

        {/* ======================================= */}
        {/* SUBJECT-WISE REPORTS TAB */}
        {/* ======================================= */}
        <TabsContent value="subject-wise" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Subject Attendance Report (Snapshot)</CardTitle>
                <Button onClick={() => exportReport('subject')} variant="outline" className="gap-2">
                  <Download className="w-4 h-4" />
                  Export CSV
                </Button>
              </div>
              <CardDescription>
                Subject-wise attendance snapshot for the end date: **{endDate}**
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Subject Code</TableHead>
                    <TableHead>Subject Name</TableHead>
                    <TableHead>Total Marks</TableHead>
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
            </CardContent>
          </Card>
        </TabsContent>

        {/* ======================================= */}
        {/* DATE-WISE ANALYSIS TAB (New) */}
        {/* ======================================= */}
        <TabsContent value="date-wise" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Date-wise Analysis</CardTitle>
                <Button onClick={() => exportReport('date')} variant="outline" className="gap-2">
                  <Download className="w-4 h-4" />
                  Export CSV
                </Button>
              </div>
              <CardDescription>
                Overall daily attendance trends from {startDate} to {endDate}
              </CardDescription>
            </CardHeader>
            <CardContent>
            {dateAnalysis.length > 0 ? (
                <Table>
                    <TableHeader>
                    <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Total Marks</TableHead>
                        <TableHead>Present/Late</TableHead>
                        <TableHead>Absent</TableHead>
                        <TableHead>Overall Attendance %</TableHead>
                    </TableRow>
                    </TableHeader>
                    <TableBody>
                    {dateAnalysis.map((analysis, index) => (
                        <TableRow key={index}>
                        <TableCell className="font-medium">{analysis.attendance_date}</TableCell>
                        <TableCell>{analysis.total_records}</TableCell>
                        <TableCell>
                            <Badge className="bg-success/10 text-success border-success hover:bg-success/20">
                            {analysis.total_present_late}
                            </Badge>
                        </TableCell>
                        <TableCell>
                            <Badge className="bg-destructive/10 text-destructive border-destructive hover:bg-destructive/20">
                            {analysis.total_absent}
                            </Badge>
                        </TableCell>
                        <TableCell>
                            <Badge 
                            variant={analysis.overall_percentage >= 80 ? "default" : "destructive"}
                            className={analysis.overall_percentage >= 80 ? "bg-primary text-white" : ""}
                            >
                            {analysis.overall_percentage.toFixed(1)}%
                            </Badge>
                        </TableCell>
                        </TableRow>
                    ))}
                    </TableBody>
                </Table>
            ) : (
                <div className="text-center py-12">
                    <BarChart3 className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                    <p className="text-lg font-medium text-foreground">No Attendance Data</p>
                    <p className="text-muted-foreground">
                    No attendance records found for the selected date range.
                    </p>
                </div>
            )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}