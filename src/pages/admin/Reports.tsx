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

export default function Reports() {
  const [attendanceReports, setAttendanceReports] = useState<AttendanceReport[]>([]);
  const [subjectReports, setSubjectReports] = useState<SubjectReport[]>([]);
  const [startDate, setStartDate] = useState(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      setLoading(true);

      // Fetch student attendance reports
      const { data: attendanceData, error: attendanceError } = await supabase
        .rpc('get_attendance_reports', {
          start_date: startDate,
          end_date: endDate,
          subject_filter: selectedSubject || null
        });

      if (attendanceError) {
        console.warn('RPC function not found, using basic query');
        // Fallback to basic query if RPC doesn't exist
        const { data: basicData, error: basicError } = await supabase
          .from('attendance')
          .select(`
            *,
            students (student_id, name),
            subjects (subject_code, subject_name)
          `)
          .gte('attendance_date', startDate)
          .lte('attendance_date', endDate);

        if (basicError) throw basicError;
        
        // Process the data manually
        const processedData = processAttendanceData(basicData || []);
        setAttendanceReports(processedData);
      } else {
        setAttendanceReports(attendanceData || []);
      }

      // Fetch subject reports for today
      const { data: subjectData, error: subjectError } = await supabase
        .rpc('get_subject_reports', {
          report_date: endDate
        });

      if (subjectError) {
        console.warn('Subject reports RPC not found, using basic query');
        // Fallback query
        const { data: basicSubjectData, error: basicSubjectError } = await supabase
          .from('attendance')
          .select(`
            *,
            subjects (subject_code, subject_name)
          `)
          .eq('attendance_date', endDate);

        if (basicSubjectError) throw basicSubjectError;
        
        const processedSubjectData = processSubjectData(basicSubjectData || []);
        setSubjectReports(processedSubjectData);
      } else {
        setSubjectReports(subjectData || []);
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
  };

  const processAttendanceData = (data: any[]): AttendanceReport[] => {
    const grouped = data.reduce((acc, record) => {
      const key = `${record.student_id}-${record.subject_id}`;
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
    }, {});

    return Object.values(grouped);
  };

  const processSubjectData = (data: any[]): SubjectReport[] => {
    const grouped = data.reduce((acc, record) => {
      const key = record.subject_id;
      if (!acc[key]) {
        acc[key] = {
          subject_code: record.subjects?.subject_code || '',
          subject_name: record.subjects?.subject_name || '',
          total_students: 0,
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
    }, {});

    return Object.values(grouped);
  };

  const exportReport = (type: string) => {
    const data = type === 'student' ? attendanceReports : subjectReports;
    const csv = convertToCSV(data);
    downloadCSV(csv, `${type}_attendance_report_${new Date().toISOString().split('T')[0]}.csv`);
  };

  const convertToCSV = (data: any[]) => {
    if (data.length === 0) return '';
    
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
                <p className="text-muted-foreground text-sm">Total Records</p>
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
                  {attendanceReports.length > 0 
                    ? Math.round(attendanceReports.reduce((acc, r) => acc + r.attendance_percentage, 0) / attendanceReports.length)
                    : 0}%
                </p>
                <p className="text-muted-foreground text-sm">Avg Attendance</p>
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
                <p className="text-muted-foreground text-sm">Active Subjects</p>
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
                  {Math.ceil((new Date(endDate).getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24))}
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