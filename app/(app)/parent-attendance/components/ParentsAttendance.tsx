"use client";

import { useEffect, useState, useMemo } from "react";
import { getStudentClassesByYear, type StudentClassItem, type StudentClassStudentItem } from "../../../(shared)/(api)/student";
import { markParentAttendance } from "../../../(shared)/(api)/attendance";
import useAttendanceStore from "../../../(shared)/(store)/attendanceStore";
import { getAttendanceSunday, getSchoolYear } from "../../../(shared)/utils/dateUtil";
import Alert from "../../../(shared)/(modal)/Alert";
import Search from "../../../(shared)/(components)/Search";

type ParentType = "MOTHER" | "FATHER";
type ParentStatus = "ATTEND" | "ABSENT" | null;

interface StudentRow {
    studentId: number;
    studentClassId: number;
    name: string;
    classRoomId: number;
    className: string;
    motherStatus: ParentStatus;
    fatherStatus: ParentStatus;
}

interface ClassGroup {
    classRoomId: number;
    className: string;
    students: StudentRow[];
}

const PARENTS = [
    { type: "MOTHER", field: "motherStatus", label: "어머니" },
    { type: "FATHER", field: "fatherStatus", label: "아버지" },
] as const;

const presentCount = (group: ClassGroup) =>
    group.students.reduce((sum, s) => sum + PARENTS.filter(({ field }) => s[field] === "ATTEND").length, 0);

export default function ParentsAttendance() {
    const sunday = getAttendanceSunday();

    const { parentAttendances, getAttendances } = useAttendanceStore();
    const [baseStudents, setBaseStudents] = useState<Omit<StudentRow, "motherStatus" | "fatherStatus">[]>([]);
    const [overrides, setOverrides] = useState<Map<number, { motherStatus: ParentStatus; fatherStatus: ParentStatus }>>(new Map());
    const [search, setSearch] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [alertOpen, setAlertOpen] = useState(false);
    const [alertType, setAlertType] = useState<"success" | "error">("success");
    const [alertMessage, setAlertMessage] = useState("");

    useEffect(() => {
        const fetchData = async () => {
            try {
                setIsLoading(true);
                const schoolTypePriority = (t: string) =>
                    t === "ELEMENTARY" ? 0 : t === "MIDDLE" ? 1 : t === "HIGH" ? 2 : 3;
                const classesData = (await getStudentClassesByYear(getSchoolYear(sunday), sunday)).sort((a, b) => {
                    const typeDiff = schoolTypePriority(a.schoolType) - schoolTypePriority(b.schoolType);
                    if (typeDiff !== 0) return typeDiff;
                    const gradeDiff = a.grade - b.grade;
                    if (gradeDiff !== 0) return gradeDiff;
                    return a.classNumber - b.classNumber;
                });
                const allStudents: Omit<StudentRow, "motherStatus" | "fatherStatus">[] = [];
                classesData.forEach((classItem: StudentClassItem) => {
                    const schoolTypeLabel =
                        classItem.schoolType === "MIDDLE" ? "중학교" :
                        classItem.schoolType === "HIGH" ? "고등학교" :
                        classItem.schoolType === "ELEMENTARY" ? "초등학교" :
                        classItem.schoolType;
                    const className = classItem.className ?? `${schoolTypeLabel} ${classItem.grade}학년 ${classItem.classNumber}반`;
                    classItem.students?.forEach((student: StudentClassStudentItem) => {
                        allStudents.push({
                            studentId: student.studentId,
                            studentClassId: student.id,
                            name: student.studentName,
                            classRoomId: classItem.classRoomId,
                            className,
                        });
                    });
                });
                setBaseStudents(allStudents);
                await getAttendances(sunday);
            } catch (error) {
                console.error("학생 정보 조회 실패:", error);
            } finally {
                setIsLoading(false);
            }
        };
        fetchData();
    }, [sunday]);

    const classGroups: ClassGroup[] = useMemo(() => {
        const attendanceMap = new Map(parentAttendances.map((a) => [a.studentId, a]));
        const groupMap = new Map<number, ClassGroup>();
        baseStudents.forEach((s) => {
            const override = overrides.get(s.studentId);
            const record = attendanceMap.get(s.studentId);
            const student: StudentRow = {
                ...s,
                motherStatus: override?.motherStatus ?? (record?.motherStatus as ParentStatus) ?? null,
                fatherStatus: override?.fatherStatus ?? (record?.fatherStatus as ParentStatus) ?? null,
            };
            if (!groupMap.has(s.classRoomId)) {
                groupMap.set(s.classRoomId, { classRoomId: s.classRoomId, className: s.className, students: [] });
            }
            groupMap.get(s.classRoomId)!.students.push(student);
        });
        return Array.from(groupMap.values());
    }, [baseStudents, parentAttendances, overrides]);

    const filteredGroups: ClassGroup[] = useMemo(() => {
        if (!search) return classGroups;
        return classGroups
            .map((g) => ({ ...g, students: g.students.filter((s) => s.name.includes(search)) }))
            .filter((g) => g.students.length > 0);
    }, [classGroups, search]);

    const handleAttend = async (studentId: number, parentType: ParentType, currentStatus: ParentStatus) => {
        const field = parentType === "MOTHER" ? "motherStatus" : "fatherStatus";
        const newStatus = currentStatus === "ATTEND" ? "ABSENT" : "ATTEND";

        setOverrides((prev) => {
            const next = new Map(prev);
            const current = next.get(studentId) ?? { motherStatus: null, fatherStatus: null };
            next.set(studentId, { ...current, [field]: newStatus });
            return next;
        });

        try {
            await markParentAttendance(studentId, sunday, parentType, newStatus);
            await getAttendances(sunday);
            setAlertType("success");
            setAlertMessage(newStatus === "ATTEND" ? "출석 체크가 완료되었습니다." : "출석이 취소되었습니다.");
            setAlertOpen(true);
        } catch (error) {
            console.error("출석 처리 실패:", error);
            setOverrides((prev) => {
                const next = new Map(prev);
                const current = next.get(studentId) ?? { motherStatus: null, fatherStatus: null };
                next.set(studentId, { ...current, [field]: currentStatus });
                return next;
            });
            setAlertType("error");
            setAlertMessage("처리 중 오류가 발생했습니다.");
            setAlertOpen(true);
        }
    };

    return (
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <h1 className="text-2xl font-bold text-foreground">부모님 출석 체크</h1>
                <Search searchQuery={search} onSearchChange={setSearch} />
            </div>
            {isLoading ? (
                <p role="status" className="py-16 text-center text-sm text-gray-500 dark:text-gray-400">명단을 불러오고 있습니다.</p>
            ) : filteredGroups.length === 0 ? (
                <p className="py-16 text-center text-sm text-gray-500 dark:text-gray-400">{search ? "검색 결과가 없습니다" : "학생이 없습니다"}</p>
            ) : (
                <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2 2xl:grid-cols-3">
                    {filteredGroups.map((group) => (
                        <section key={group.classRoomId} className="rounded-2xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900 p-4">
                            <div className="flex items-baseline justify-between pb-2">
                                <h2 className="font-semibold text-foreground">{group.className}</h2>
                                <span className="text-sm tabular-nums text-gray-500 dark:text-gray-400">{presentCount(group)}/{group.students.length * 2}명</span>
                            </div>
                            <ul className="divide-y divide-gray-200 border-t border-gray-200 dark:divide-gray-700 dark:border-gray-700">
                                {group.students.map((student) => (
                                    <li key={student.studentId} className="flex min-h-14 items-center gap-2">
                                        <span className="min-w-0 flex-1 text-sm font-medium text-foreground">{student.name}</span>
                                        {PARENTS.map(({ type, field, label }) => {
                                            const present = student[field] === "ATTEND";
                                            return (
                                                <button
                                                    key={type}
                                                    type="button"
                                                    aria-pressed={present}
                                                    aria-label={`${student.name} ${label} 출석`}
                                                    onClick={() => handleAttend(student.studentId, type, student[field])}
                                                    className={`h-9 w-20 rounded-lg border text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-brand ${
                                                        present
                                                            ? "border-brand bg-brand-soft text-brand-text"
                                                            : "border-gray-200 text-gray-500 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-800"
                                                    }`}
                                                >
                                                    {label}
                                                </button>
                                            );
                                        })}
                                    </li>
                                ))}
                            </ul>
                        </section>
                    ))}
                </div>
            )}

            <Alert
                open={alertOpen}
                onOpenChange={setAlertOpen}
                type={alertType}
                message={alertMessage}
            />
        </div>
    );
}
