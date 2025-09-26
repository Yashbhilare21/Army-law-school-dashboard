import { useState, useEffect } from "react";
import { Users, Clock, BookOpen, TrendingUp } from "lucide-react";
import { StatCard } from "@/components/StatCard";
import { supabase } from "@/integrations/supabase/client";

export default function Dashboard() {
  const [stats, setStats] = useState({
    totalStudents: 0,
    presentToday: 0,
    totalSubjects: 0,
    averageAttendance: 0
  });

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      // 1. Fetch total students (using server-side count)
      const { count: studentsCount, error: studentsError } = await supabase
        .from('students')
        .select('*', { count: 'exact', head: true })
        .eq('is_active', true);

      if (studentsError) throw studentsError;

      // 2. Set the target date. Using the seed date '2025-09-25' for consistency.
      // NOTE: When going live, you would revert this to use a dynamic date:
      // const today = new Date().toISOString().split('T')[0];
      const TODAY_DATE = '2025-09-25'; 
      
      // 3. Fetch today's attendance
      const { data: todayAttendance, error: attendanceError } = await supabase
        .from('attendance')
        .select('status')
        .eq('attendance_date', TODAY_DATE);
        
      if (attendanceError) throw attendanceError;

      // Calculate present/late count
      const presentToday = todayAttendance?.filter(a => a.status === 'present' || a.status === 'late').length || 0;

      // 4. Fetch total subjects (FIXED: Removed .eq('is_active', true) filter)
      const { count: subjectsCount, error: subjectsError } = await supabase
        .from('subjects')
        .select('*', { count: 'exact', head: true }); 
      
      if (subjectsError) throw subjectsError;


      // 5. Calculate average attendance
      const averageAttendance = studentsCount 
        ? Math.round((presentToday / studentsCount) * 100) 
        : 0;

      setStats({
        totalStudents: studentsCount || 0,
        presentToday,
        totalSubjects: subjectsCount || 0,
        averageAttendance
      });
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
      // Optional: set stats to zero or show an error state
      setStats({
        totalStudents: 0,
        presentToday: 0,
        totalSubjects: 0,
        averageAttendance: 0
      });
    }
  };
  
  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground mt-2">
          Welcome back! Here's what's happening at Army Law College today.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Students"
          value={stats.totalStudents.toString()}
          subtitle="Active students"
          icon={Users}
          trend={{ value: 8, isPositive: true }}
        />
        <StatCard
          title="Present Today"
          value={stats.presentToday.toString()}
          subtitle={`${stats.averageAttendance}% attendance`}
          icon={Clock}
          trend={{ value: 3, isPositive: true }}
        />
        <StatCard
          title="Total Subjects"
          value={stats.totalSubjects.toString()}
          subtitle="Active courses"
          icon={BookOpen}
        />
        <StatCard
          title="Average Attendance"
          value={`${stats.averageAttendance}%`}
          subtitle="Today"
          icon={TrendingUp}
          trend={{ value: 2, isPositive: true }}
        />
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="academic-card p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">Recent Attendance</h3>
          {/* NOTE: This section is currently hardcoded dummy data. */}
          <div className="space-y-4">
            {[
              { time: "09:26", subject: "Constitutional Law", attendance: "28/30" },
              { time: "10:22", subject: "Criminal Law", attendance: "25/28" },
              { time: "11:35", subject: "Family Law", attendance: "30/32" },
              { time: "12:24", subject: "Property Law", attendance: "27/29" },
            ].map((item, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-accent/50 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-primary rounded-full"></div>
                  <div>
                    <p className="font-medium text-foreground">{item.subject}</p>
                    <p className="text-sm text-muted-foreground">{item.time}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-foreground">{item.attendance}</p>
                  <p className="text-xs text-muted-foreground">Students</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="academic-card p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">Today's Schedule</h3>
          {/* NOTE: This section is currently hardcoded dummy data. */}
          <div className="space-y-4">
            {[
              { time: "8:30-9:20", subject: "Law of Crimes", faculty: "Ms. Anurita Yadav", room: "Room 1" },
              { time: "9:20-10:10", subject: "Family Law", faculty: "Dr. Hrishikesh Honkalas", room: "Room 1" },
              { time: "10:30-11:20", subject: "Law of Contract", faculty: "Dr. Madhushree Joshi", room: "Room 1" },
              { time: "11:20-12:10", subject: "Constitutional Law", faculty: "Mr. Ajay Tambulkar", room: "Room 1" },
            ].map((item, index) => (
              <div key={index} className="flex items-start gap-3 p-3 bg-accent/30 rounded-lg">
                <div className="w-16 text-xs font-medium text-primary bg-primary/10 px-2 py-1 rounded">
                  {item.time}
                </div>
                <div className="flex-1">
                  <p className="font-medium text-foreground">{item.subject}</p>
                  <p className="text-sm text-muted-foreground">{item.faculty}</p>
                  <p className="text-xs text-muted-foreground">{item.room}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}