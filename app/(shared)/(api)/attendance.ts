import axios from "./apiClient";

export interface StudentDailyAttendance {
  studentId: number;
  studentName: string;
  attendanceStatus: "ATTEND" | "LATE" | "ABSENT" | "OTHER" | "UNCHECKED";
}

export const getStudentDailyAttendances = async (schoolYear: number, date: string): Promise<StudentDailyAttendance[]> => {
  const response = await axios.get(
    `${process.env.API_URL}/attendances/year/${schoolYear}/date/${date}`
  );
  return response.data;
};

export interface AttendanceStudentItem {
  studentId: number;
  status: string;
}

export interface AttendanceClassItem {
  classRoomId?: number;
  class_room_id?: number;
  students: AttendanceStudentItem[];
}

export interface AttendanceSummary {
  attendCount: number;
  lateCount: number;
  absentCount: number;
  otherCount: number;
  uncheckedCount: number;
  totalCount: number; // 장기 미출석은 빠져 있다.
  longTermAbsentCount: number;
  attendanceRate: number; // 지각을 포함한 퍼센트
}

// 하루의 학생·선생님 출석 집계
export const getDailySummary = async (date: string): Promise<Record<"students" | "teachers", AttendanceSummary>> => {
  const response = await axios.get(`${process.env.API_URL}/attendances/summary/daily`, { params: { date } });
  return response.data;
};

// 학생 출석 정보 (반별 출석 정보)
export const getStudentAttendances = async (schoolYear: number, date: string): Promise<AttendanceClassItem[]> => {
    const response = await axios.get(
        `${process.env.API_URL}/attendances/classes/year/${schoolYear}/date/${date}`
    );
    return response.data;
};

// 선생님 출석 정보
export const getTeacherAttendances = async (date: string) => {
    const response = await axios.get(
        `${process.env.API_URL}/attendance/teachers/status?date=${date}`
    );
    return response.data;
};



// 선생님 출석 체크
export const markTeacherAttendance = async (teacherId: number, status: "ATTEND" | "LATE" | "ABSENT" | "OTHER", date: string) => {
    const url = `${process.env.API_URL}/attendance/teacher/mark?teacherId=${teacherId}&status=${status}&date=${date}`;
    
    try {
        const response = await axios.post(url, {}, {
            headers: {
                'Content-Type': 'application/json'
            }
        });
        return response.data;
    } catch (error: any) {
        throw error;
    }
};

// 학생 출석 체크. studentClassId가 아니라 studentId를 받는다.
export const markStudentAttendance = async (studentId: number, date: string, schoolYear: number, status: "ATTEND" | "LATE" | "ABSENT" | "OTHER") => {
    const url = `${process.env.API_URL}/attendances/students/${studentId}/${date}`;
    
    try {
        const response = await axios.put(url, { status }, {
            params: { schoolYear },
            headers: {
                'Content-Type': 'application/json'
            }
        });
        return response.data;
    } catch (error: any) {
        throw error;
    }
};

// 출석부 내보내기
export const getAttendanceReport = async (date: string) => {
    try {
        const response = await axios.get(
            `${process.env.API_URL}/attendances/report-by-date`,
            {
                params: { date },
                responseType: "text",
            }
        );
        return response.data as string;
    } catch (error: any) {
        console.error("Attendance Report API Error Response:", error.response?.data);
        console.error("Attendance Report API Error Status:", error.response?.status);
        throw error;
    }
};

// 부모님 출석 체크
export const markParentAttendance = async (studentId: number, date: string, parentType: "MOTHER" | "FATHER", status: "ATTEND" | "ABSENT") => {
    const parent = parentType === "MOTHER" ? "mother" : "father";
    const url = `${process.env.API_URL}/parent-attendance/${studentId}/${date}/${parent}`;
    const response = await axios.put(url, { status }, {
        headers: { 'Content-Type': 'application/json' }
    });
    return response.data;
};

// 부모님 출석 조회
export const getParentAttendances = async (date: string): Promise<{ studentId: number; studentName: string; date: number[]; motherStatus: string | null; fatherStatus: string | null }[]> => {
    const response = await axios.get(
        `${process.env.API_URL}/parent-attendance/date/${date}`
    );
    return response.data;
};

// 부모님 출석 통계 (참관수업)
export interface ParentAttendanceStats {
    totalStudents: number;
    studentsWithParent: number;
    totalParentsAttended: number;
}

export const getParentAttendanceStats = async (date: string): Promise<ParentAttendanceStats> => {
    const response = await axios.get(
        `${process.env.API_URL}/parent-attendance/date/${date}/stats`
    );
    return response.data;
};

// 학년별 일요일 출석 통계
export const getGradeSundayStats = async () => {
    const response = await axios.get(
        `${process.env.API_URL}/attendances/summary/grades/sundays`
    );
    return response.data;
};

