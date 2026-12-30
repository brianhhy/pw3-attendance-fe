import { create } from "zustand";
import { getStudentAttendances, getTeacherAttendances, getParentAttendances } from "../(api)/attendance";
import type { AttendanceClassItem } from "../(api)/attendance";
import { getStudentsList } from "../(api)/student";
import { getTeacherList } from "../(api)/teacher";
import { getAttendanceSunday } from "../utils/dateUtil";

interface ClassInfo {
    id: number;
    schoolType: string;
    grade: number;
    classNumber: number;
    name: string;
}

interface StudentItem {
    id: number;
    name: string;
    birth: string | null;
    sex: string | null;
    phone: string | null;
    parentPhone: string | null;
    school: string | null;
    memo: string | null;
    deletedAt: string | null;
    classesByYear: {
        [year: string]: ClassInfo[];
    };
}

interface TeacherClassInfo {
    schoolType: string;
    grade: number;
    classNumber: number;
}

interface TeacherItem {
    id: number;
    name: string;
    number: string;
    status: string;
    classesByYear?: {
        [year: string]: TeacherClassInfo[];
    };
}

interface StudentAttendance {
    id: number;
    studentId: number;
    date: string;
    status: "attended" | "late" | "absent";
    time?: string;
}


interface TeacherAttendance {
    id: number;
    teacherId: number;
    date: string;
    status: "attended" | "late" | "absent" | "ATTEND" | "LATE" | "ABSENT";
    time?: string;
}

interface RecentSearchItem {
    id: number;
    name: string;
    description: string;
    type: "student" | "teacher";
    status: "before" | "attended" | "late" | "absent";
    time?: string;
}

interface ParentAttendanceItem {
    studentId: number;
    studentName: string;
    date: number[];
    motherStatus: string | null;
    fatherStatus: string | null;
}

interface AttendanceStore {
    students: StudentItem[];
    teachers: TeacherItem[];
    getStudents: () => Promise<void>;
    getTeachers: () => Promise<void>;

    studentAttendances: StudentAttendance[];
    teacherAttendances: TeacherAttendance[];
    classAttendanceData: AttendanceClassItem[];
    parentAttendances: ParentAttendanceItem[];
    // 출석 기준일. 항상 일요일이다.
    selectedDate: string;
    setSelectedDate: (date: string) => void;
    getAttendances: (date?: string) => Promise<void>;

    selectedItem: RecentSearchItem | null;
    setSelectedItem: (item: RecentSearchItem | null) => void;
}

// 날짜를 빠르게 연속으로 바꿀 때 getAttendances가 겹쳐 호출될 수 있다.
// 응답 도착 순서가 요청 순서와 다를 수 있으므로, 가장 최근에 시작된 요청의 결과만 반영한다.
let latestAttendancesRequestId = 0;

const useAttendanceStore = create<AttendanceStore>((set, get) => ({
    students: [],
    teachers: [],

    studentAttendances: [],
    teacherAttendances: [],
    classAttendanceData: [],
    parentAttendances: [],
    selectedDate: getAttendanceSunday(),

    selectedItem: null,

    setSelectedItem: (item: RecentSearchItem | null) => {
        set({ selectedItem: item });
    },

    // 전체 학생 목록을 API에서 불러와 store에 저장한다.
    getStudents: async () => {
        try {
            const response = await getStudentsList();
            set({ students: response || [] });
        } catch (error) {
            set({ students: [] });
        }
    },

    // 전체 선생님 목록을 API에서 불러와 store에 저장한다.
    getTeachers: async () => {
        try {
            const response = await getTeacherList();
            set({ teachers: response || [] });
        } catch (error) {
            set({ teachers: [] });
        }
    },

    // 선택된 날짜를 그 주의 일요일로 변경하고 출석 데이터를 갱신한다.
    setSelectedDate: (date: string) => {
        const sunday = getAttendanceSunday(date);
        set({ selectedDate: sunday });
        get().getAttendances(sunday);
    },

    // 지정된 날짜가 속한 주의 일요일 기준으로 학생·선생님·학부모 출석 데이터를 한 번에 조회하여 store에 저장한다.
    getAttendances: async (date?: string) => {
        const targetDate = getAttendanceSunday(date || get().selectedDate);
        const schoolYear = Number(targetDate.slice(0, 4));
        const requestId = ++latestAttendancesRequestId;

        try {
            const [classAttendanceData, teacherData, parentData] = await Promise.all([
                getStudentAttendances(schoolYear, targetDate),
                getTeacherAttendances(targetDate),
                getParentAttendances(targetDate),
            ]);

            // 응답이 오는 동안 더 최근 날짜의 요청이 시작됐다면, 이 결과는 오래된 것이므로 버린다.
            if (requestId !== latestAttendancesRequestId) return;

            set({
                classAttendanceData: classAttendanceData || [],
                teacherAttendances: teacherData || [],
                parentAttendances: parentData || [],
                selectedDate: targetDate,
            });
        } catch (error) {
            if (requestId !== latestAttendancesRequestId) return;
            set({
                classAttendanceData: [],
                teacherAttendances: [],
                parentAttendances: [],
            });
        }
    },
}));

export default useAttendanceStore;
