import { useState } from "react";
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

// Sample data based on the uploaded images
const studentsData = [
  { id: "18", name: "Harsh", department: "Department", punches: 2, year: "3rd", lastSeen: "12:20" },
  { id: "220002", name: "Aditya", department: "Department", punches: 1, year: "3rd", lastSeen: "09:26" },
  { id: "220003", name: "Aditya", department: "Department", punches: 1, year: "3rd", lastSeen: "13:18" },
  { id: "220005", name: "Akanksha", department: "Department", punches: 2, year: "3rd", lastSeen: "10:22" },
  { id: "220008", name: "Anjum", department: "Department", punches: 2, year: "3rd", lastSeen: "08:44" },
  { id: "220011", name: "Bharati", department: "Department", punches: 2, year: "3rd", lastSeen: "08:44" },
  { id: "220016", name: "Dona", department: "Department", punches: 3, year: "3rd", lastSeen: "09:23" },
  { id: "220018", name: "Geethu", department: "Department", punches: 1, year: "3rd", lastSeen: "11:28" },
  { id: "220022", name: "Kamakshi", department: "Department", punches: 2, year: "4th", lastSeen: "08:48" },
  { id: "220023", name: "Kumari", department: "Department", punches: 2, year: "4th", lastSeen: "08:40" },
  { id: "220024", name: "Lalita", department: "Department", punches: 3, year: "4th", lastSeen: "10:16" },
  { id: "220026", name: "Muskan", department: "Department", punches: 2, year: "4th", lastSeen: "10:16" },
  { id: "220027", name: "Neha", department: "Department", punches: 2, year: "4th", lastSeen: "08:33" },
  { id: "220028", name: "Nikhil", department: "Department", punches: 3, year: "4th", lastSeen: "08:36" },
  { id: "220041", name: "Reshmi", department: "Department", punches: 7, year: "5th", lastSeen: "08:38" },
  { id: "230001", name: "AARYAN", department: "Department", punches: 1, year: "5th", lastSeen: "08:40" },
  { id: "230003", name: "AASHI", department: "Department", punches: 4, year: "5th", lastSeen: "08:38" },
  { id: "230005", name: "AKANKSHA", department: "Department", punches: 3, year: "5th", lastSeen: "10:36" },
];

const currentSchedule = {
  "8:30-9:20": "Law of Crimes - Ms. Anurita Yadav",
  "9:20-10:10": "Family Law - Dr. Hrishikesh Honkalas", 
  "10:30-11:20": "Law of Contract - Dr. Madhushree Joshi",
  "11:20-12:10": "Constitutional Law - Mr. Ajay Tambulkar",
  "12:10-1:00": "Optional Subjects"
};

export default function Students() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedYear, setSelectedYear] = useState("all");

  const filteredStudents = studentsData.filter(student => {
    const matchesSearch = student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         student.id.includes(searchTerm);
    const matchesYear = selectedYear === "all" || student.year === selectedYear;
    return matchesSearch && matchesYear;
  });

  const getAttendanceStatus = (punches: number) => {
    if (punches >= 3) return { status: "Excellent", color: "bg-success" };
    if (punches >= 2) return { status: "Good", color: "bg-primary" };
    if (punches >= 1) return { status: "Present", color: "bg-warning" };
    return { status: "Absent", color: "bg-destructive" };
  };

  const getCurrentSubject = (time: string) => {
    const currentHour = parseInt(time.split(":")[0]);
    const currentMin = parseInt(time.split(":")[1]);
    
    if (currentHour === 8 || (currentHour === 9 && currentMin < 20)) return "Law of Crimes";
    if (currentHour === 9 || (currentHour === 10 && currentMin < 10)) return "Family Law";
    if (currentHour === 10 || (currentHour === 11 && currentMin < 20)) return "Law of Contract";
    if (currentHour === 11 || (currentHour === 12 && currentMin < 10)) return "Constitutional Law";
    if (currentHour === 12) return "Optional Subjects";
    return "Break Time";
  };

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
            <TabsTrigger value="all">All Years</TabsTrigger>
            <TabsTrigger value="3rd">3rd Year</TabsTrigger>
            <TabsTrigger value="4th">4th Year</TabsTrigger>
            <TabsTrigger value="5th">5th Year</TabsTrigger>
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
              <TableHead>Year</TableHead>
              <TableHead>Total Punches</TableHead>
              <TableHead>Attendance Status</TableHead>
              <TableHead>Last Seen</TableHead>
              <TableHead>Current Subject</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredStudents.map((student) => {
              const attendance = getAttendanceStatus(student.punches);
              const currentSubject = getCurrentSubject(student.lastSeen);
              
              return (
                <TableRow key={student.id}>
                  <TableCell className="font-medium">{student.id}</TableCell>
                  <TableCell>{student.name}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{student.year} Year</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{student.punches}</span>
                      <div className="flex gap-1">
                        {Array.from({ length: Math.min(student.punches, 5) }).map((_, i) => (
                          <div key={i} className="w-2 h-2 bg-primary rounded-full"></div>
                        ))}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge className={`${attendance.color} text-white`}>
                      {attendance.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono">{student.lastSeen}</TableCell>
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
            {filteredStudents.filter(s => s.punches >= 2).length}
          </p>
          <p className="text-muted-foreground text-sm">Present Today</p>
        </div>
        <div className="academic-card p-4 text-center">
          <p className="text-2xl font-bold text-warning">
            {filteredStudents.filter(s => s.punches === 1).length}
          </p>
          <p className="text-muted-foreground text-sm">Partially Present</p>
        </div>
        <div className="academic-card p-4 text-center">
          <p className="text-2xl font-bold text-destructive">
            {filteredStudents.filter(s => s.punches === 0).length}
          </p>
          <p className="text-muted-foreground text-sm">Absent</p>
        </div>
      </div>
    </div>
  );
}