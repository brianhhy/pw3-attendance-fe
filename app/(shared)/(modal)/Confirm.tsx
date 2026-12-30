"use client"

import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"

interface ConfirmProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
  type: "student" | "teacher"
  mode?: "delete" | "assign"
  selectedPerson?: { id: number; name: string; type: "student" | "teacher" }
  selectedClass?: { id: number; name: string; schoolType: string; grade: number; classNumber: number; teacherName?: string }
}

export default function Confirm({ 
  open, 
  onOpenChange, 
  onConfirm, 
  type, 
  mode = "delete",
  selectedPerson,
  selectedClass
}: ConfirmProps) {
  const isStudent = type === "student"
  const targetName = isStudent ? "학생" : "선생님"
  const isAssignMode = mode === "assign"

  
  const handleConfirm = () => {
    onConfirm()
    onOpenChange(false)
  }

  const getSchoolTypeName = (schoolType: string): string => {
    switch (schoolType) {
      case "MIDDLE":
        return "중학교";
      case "HIGH":
        return "고등학교";
      case "ELEMENTARY":
        return "초등학교";
      default:
        return "학교";
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="content-center sm:max-w-[440px]">
            <div>
              {isAssignMode ? (
                <>
                  <DialogTitle className="mb-3 text-foreground">
                    반 배정 확인
                  </DialogTitle>
                  <div className="text-sm leading-relaxed text-gray-600 dark:text-gray-300 space-y-2">
                    <div>
                      <span className="font-medium text-foreground">{targetName}:</span>{" "}
                      <span className="text-gray-600 dark:text-gray-300">{selectedPerson?.name}</span>
                    </div>
                    {selectedClass && (
                      <div>
                        <span className="font-medium text-foreground">반:</span>{" "}
                        <span className="text-gray-600 dark:text-gray-300">
                          {getSchoolTypeName(selectedClass.schoolType)} {selectedClass.grade}학년 {selectedClass.classNumber}반
                        </span>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <DialogTitle className="mb-3 text-foreground">
                    {targetName} 정보를 삭제할까요?
                  </DialogTitle>
                  <DialogDescription className="text-sm leading-relaxed text-gray-600 dark:text-gray-300">
                    {isStudent ? (
                      <>현재까지 저장된 <span className="font-semibold text-foreground">학생의 출석 기록</span>이 영구적으로 삭제됩니다.</>
                    ) : (
                      <><span className="font-semibold text-foreground">오늘부터 선생님 명단에서 빠집니다.</span> 어제까지의 명단과 출석 기록은 그대로 남습니다. 잠시 쉬는 선생님은 휴직 처리를 이용해 주세요.</>
                    )}
                  </DialogDescription>
                </>
              )}
            </div>

        <DialogFooter className="mt-2 flex-row justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            취소
          </Button>
          <Button
            type="button"
            onClick={handleConfirm}
            variant={isAssignMode ? "default" : "destructive"}
          >
            {isAssignMode ? "배정" : "삭제"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}