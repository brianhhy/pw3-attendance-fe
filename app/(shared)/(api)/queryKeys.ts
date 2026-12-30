export const queryKeys = {
  studentAttendance: (date: string) => ["student-attendance", date] as const,
  teacherAttendance: (date: string) => ["teacher-attendance", date] as const,
  // 날짜를 빼면 모든 날짜를 한꺼번에 무효화할 때 쓴다.
  dailySummary: (date?: string) => (date ? ["daily-summary", date] as const : ["daily-summary"] as const),
  students: () => ["students"] as const,
  teachers: () => ["teachers"] as const,
  monthlyStudents: (year: number) => ["monthly-students", year] as const,
  parentAttendanceStats: (date: string) => ["parent-attendance-stats", date] as const,
  birthdays: (month: number) => ["birthdays", month] as const,
  attendanceReport: (date: string) => ["attendance-report", date] as const,
  monthlyAttendanceReport: (year: number, month: number, schoolYear: number, weakClassThreshold: number) =>
    ["monthly-attendance-report", year, month, schoolYear, weakClassThreshold] as const,
  studentsList: () => ["students-list"] as const,
  // 날짜가 없으면 현재 교사 전체. 무효화할 때는 날짜별 명단까지 함께 걸린다.
  teachersList: (date?: string) => (date ? ["teachers-list", date] as const : ["teachers-list"] as const),
  teacherLeaves: (teacherId: number) => ["teacher-leaves", teacherId] as const,
  pendingAdmins: () => ["pending-admins"] as const,
  classRooms: () => ["class-rooms"] as const,
  classesByYear: (year: number) => ["classes-by-year", year] as const,
  faceImage: (type: "student" | "teacher", id: number) =>
    ["face-image", type, id] as const,
};
