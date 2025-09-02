import { Clock, MapPin, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const timetableData = {
  "3rd": {
    schedule: [
      {
        time: "8:30-9:20",
        subject: "LCC 0504 Law of Crimes",
        faculty: "Ms. Anurita Yadav",
        room: "Class Room : 1"
      },
      {
        time: "9:20-10:10",
        subject: "LCC 0503 Family Law -I",
        faculty: "Dr. Hrishikesh Honkalas",
        room: "Class Room : 1"
      },
      {
        time: "10:30-11:20",
        subject: "LCC 0502 Law of Contract-I",
        faculty: "Dr. Madhushree Joshi",
        room: "Class Room : 1"
      },
      {
        time: "11:20-12:10",
        subject: "LCC 0501 Constitutional Law-I",
        faculty: "Mr. Ajay Tambulkar",
        room: "Class Room : 1"
      },
      {
        time: "12:10-1:00",
        subject: "Optional Subjects",
        faculty: "Various Faculty",
        room: "Class Room : 1",
        options: [
          "LDSE 0505 Health and Food Law",
          "LDSE 0507 Criminal Psychology",
          "LGE 0509 Intellectual Property Rights"
        ]
      }
    ]
  },
  "4th": {
    schedule: [
      {
        time: "8:30-9:20",
        subject: "LC 0703 Public International Law",
        faculty: "Mr. Ajay Tambulkar",
        room: "Class Room : 2"
      },
      {
        time: "9:20-10:10",
        subject: "LC 0704 Practical Training Paper I",
        faculty: "Ad-hoc Faculty",
        room: "Class Room : 2"
      },
      {
        time: "10:30-11:20",
        subject: "LC 0702 Property Law and Easement",
        faculty: "Ad-hoc Faculty",
        room: "Class Room : 2"
      },
      {
        time: "11:20-12:10",
        subject: "LC 0701 Constitutional Law II",
        faculty: "Mr. Ganeshappa Deshmane",
        room: "Class Room : 2"
      },
      {
        time: "12:10-1:00",
        subject: "Optional Subjects",
        faculty: "Various Faculty",
        room: "Class Room : 2",
        options: [
          "LO 0705 Comparative Constitutions",
          "LO 0706 Investment and Securities Law",
          "LO 0707 Criminal Minor Acts"
        ]
      }
    ]
  },
  "5th": {
    schedule: [
      {
        time: "8:30-9:20",
        subject: "LC 0901 Civil Procedure Code",
        faculty: "Ad-hoc Faculty (Visiting)",
        room: "Class Room : 3"
      },
      {
        time: "9:20-10:10",
        subject: "LC 0903 Environmental Law",
        faculty: "Ms. Anurita Yadav",
        room: "Class Room : 3"
      },
      {
        time: "10:30-11:20",
        subject: "LC 0904 Practical Training Paper III",
        faculty: "Mr. Ganeshappa Deshmane",
        room: "Class Room : 3"
      },
      {
        time: "11:20-12:10",
        subject: "LC 0902 Interpretation of Statutes",
        faculty: "Dr. Hrishikesh Honkalas",
        room: "Class Room : 3"
      },
      {
        time: "12:10-1:00",
        subject: "Optional Subjects",
        faculty: "Various Faculty",
        room: "Class Room : 3",
        options: [
          "LO 0905 Law on Education",
          "LO 0906 Principles of Taxation Law",
          "LO 0907 Law of Forensic Science"
        ]
      }
    ]
  }
};

const weekDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

export default function Timetable() {
  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">Class Timetable</h1>
        <p className="text-muted-foreground mt-2">
          Academic Year 2025-26 - Army Law College, Pune
        </p>
      </div>

      {/* Academic Info */}
      <div className="academic-card p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-sm text-muted-foreground">Academic Year</p>
            <p className="text-lg font-semibold text-foreground">2025-26</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Current Term</p>
            <p className="text-lg font-semibold text-foreground">Term I</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Date Generated</p>
            <p className="text-lg font-semibold text-foreground">July 2025</p>
          </div>
        </div>
      </div>

      {/* Timetable by Year */}
      <Tabs defaultValue="3rd" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="3rd">3rd Year (Semester V)</TabsTrigger>
          <TabsTrigger value="4th">4th Year (Semester VII)</TabsTrigger>
          <TabsTrigger value="5th">5th Year (Semester IX)</TabsTrigger>
        </TabsList>

        {Object.entries(timetableData).map(([year, data]) => (
          <TabsContent key={year} value={year} className="space-y-6">
            <div className="academic-card p-6">
              <h3 className="text-xl font-semibold text-foreground mb-6">
                {year === "3rd" ? "Third Year B.B.A. LL.B (Semester-V)" :
                 year === "4th" ? "Fourth Year B.B.A. LL.B (Semester-VII)" :
                 "Fifth Year B.B.A. LL.B (Semester-IX)"}
              </h3>

              {/* Weekly Schedule */}
              <div className="space-y-4">
                {weekDays.map((day) => (
                  <div key={day} className="border border-border rounded-lg overflow-hidden">
                    <div className="bg-primary/5 px-4 py-3 border-b border-border">
                      <h4 className="font-semibold text-foreground">{day}</h4>
                    </div>
                    <div className="p-4">
                      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
                        {data.schedule.map((session, index) => (
                          <div key={index} className="border border-border rounded-lg p-4 hover:bg-accent/30 transition-smooth">
                            <div className="flex items-center gap-2 mb-2">
                              <Clock className="w-4 h-4 text-primary" />
                              <Badge variant="outline" className="text-xs font-mono">
                                {session.time}
                              </Badge>
                            </div>
                            
                            <h5 className="font-medium text-foreground mb-2 text-sm">
                              {session.subject}
                            </h5>
                            
                            <div className="space-y-2 text-xs text-muted-foreground">
                              <div className="flex items-center gap-2">
                                <User className="w-3 h-3" />
                                <span>{session.faculty}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <MapPin className="w-3 h-3" />
                                <span>{session.room}</span>
                              </div>
                            </div>

                            {session.options && (
                              <div className="mt-3">
                                <p className="text-xs font-medium text-foreground mb-1">Optional Subjects:</p>
                                <div className="space-y-1">
                                  {session.options.map((option, optIndex) => (
                                    <p key={optIndex} className="text-xs text-muted-foreground">
                                      • {option}
                                    </p>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Weekend Activities */}
              <div className="mt-6 p-4 bg-accent/20 rounded-lg">
                <h4 className="font-semibold text-foreground mb-2">Weekend Schedule</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="font-medium text-foreground">Saturday (2nd & 4th)</p>
                    <p className="text-muted-foreground">• Sports</p>
                    <p className="text-muted-foreground">• Library</p>
                  </div>
                  <div>
                    <p className="font-medium text-foreground">Research & Activities</p>
                    <p className="text-muted-foreground text-xs">
                      Research, Reading, Academic Activity be specified including Library hours by the concerned class teacher.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>
        ))}
      </Tabs>

      {/* Principal Signature */}
      <div className="academic-card p-6">
        <div className="flex justify-end">
          <div className="text-right">
            <p className="font-semibold text-foreground">(Dr. Madhushree Joshi)</p>
            <p className="text-muted-foreground">Principal</p>
          </div>
        </div>
      </div>
    </div>
  );
}