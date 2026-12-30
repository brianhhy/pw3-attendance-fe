"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import TabButton from "@/app/(app)/management/components/TabButton";
import FindClassList from "@/app/(app)/management/components/FindClassList";
import RestClassList from "@/app/(app)/management/components/RestClassList";
import Alert from "./Alert";
import { assignStudentToClass, assignTeacherToClass } from "../(api)/matching";

type MatchingTabType = "student" | "teacher";

interface SelectedItem {
  id: number;
  name: string;
  type: "student" | "teacher";
  school?: string | null;
}

interface SelectedClass {
  id: number;
  schoolType: string;
  grade: number;
  classNumber: number;
  name: string;
}

interface MatchingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// 확인 모달 컴포넌트
interface MatchingConfirmModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  selectedPerson: SelectedItem | null;
  selectedClass: SelectedClass | null;
  activeTab: "student" | "teacher";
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

function MatchingConfirmModal({
  open,
  onOpenChange,
  onConfirm,
  selectedPerson,
  selectedClass,
  activeTab,
}: MatchingConfirmModalProps) {
  const handleConfirm = () => {
    onConfirm();
    onOpenChange(false);
  };

  if (!selectedPerson || !selectedClass) {
    return null;
  }

  const personType = activeTab === "student" ? "학생" : "선생님";
  const className = `${getSchoolTypeName(selectedClass.schoolType)} ${selectedClass.grade}학년 ${selectedClass.classNumber}반`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="content-center sm:max-w-[400px]">
        <DialogTitle>반 배정 확인</DialogTitle>
        <p className="text-sm leading-relaxed text-gray-600 dark:text-gray-300">
          <strong className="font-semibold text-foreground">{selectedPerson.name}</strong> {personType}을 <strong className="font-semibold text-foreground">{className}</strong>에 배정할까요?
          {selectedPerson.school && <span className="mt-1 block text-gray-500 dark:text-gray-400">{selectedPerson.school}</span>}
        </p>
        <DialogFooter className="mt-2 flex-row justify-end">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            취소
          </Button>
          <Button type="button" onClick={handleConfirm}>
            배정
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function MatchingDialog({ open, onOpenChange }: MatchingDialogProps) {
  const [matchingActiveTab, setMatchingActiveTab] = useState<MatchingTabType>("student");
  const [selectedItem, setSelectedItem] = useState<SelectedItem | null>(null);
  const [selectedClass, setSelectedClass] = useState<SelectedClass | null>(null);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [alertOpen, setAlertOpen] = useState(false);
  const [alertType, setAlertType] = useState<"success" | "error">("success");
  const [alertMessage, setAlertMessage] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [excludedStudentIds, setExcludedStudentIds] = useState<number[]>([]);
  const [excludedTeacherIds, setExcludedTeacherIds] = useState<number[]>([]);
  const handleConfirm = async () => {
    if (!selectedItem || !selectedClass) return;

    try {
      const currentYear = new Date().getFullYear();
      
      if (matchingActiveTab === "student") {
        await assignStudentToClass({
          studentId: selectedItem.id,
          classRoomId: selectedClass.id,
          schoolYear: currentYear,
        });
        
        setAlertType("success");
        setAlertMessage(`${selectedItem.name} 학생이 반에 성공적으로 배정되었습니다.`);
        setAlertOpen(true);
        
        setExcludedStudentIds((prev) => [...prev, selectedItem.id]);
      } else if (matchingActiveTab === "teacher") {
        await assignTeacherToClass({
          teacherId: selectedItem.id,
          classRoomId: selectedClass.id,
          schoolYear: currentYear,
        });
        
        setAlertType("success");
        setAlertMessage(`${selectedItem.name} 선생님이 반에 성공적으로 배정되었습니다.`);
        setAlertOpen(true);
        
        setExcludedTeacherIds((prev) => [...prev, selectedItem.id]);
      }
      
      setIsConfirmModalOpen(false);
      setSelectedItem(null);
      setSelectedClass(null);
      
      setRefreshKey((prev) => prev + 1);
    } catch (error: any) {
      console.error(`${matchingActiveTab === "student" ? "학생" : "선생님"} 배정 실패:`, error);
      
      let errorMessage = `${matchingActiveTab === "student" ? "학생" : "선생님"} 배정에 실패했습니다.`;
      if (error.response?.data) {
        const errorData = error.response.data;
        errorMessage = errorData.message || errorData.error || JSON.stringify(errorData) || errorMessage;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      setAlertType("error");
      setAlertMessage(errorMessage);
      setAlertOpen(true);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent 
          showCloseButton={true}
          className="flex flex-col sm:h-[80vh] sm:max-w-2xl"
        >
          <DialogHeader className="shrink-0">
            <DialogTitle>반 배정</DialogTitle>
            <div className="flex gap-2 pt-2">
              <TabButton
                label="학생"
                isActive={matchingActiveTab === "student"}
                onClick={() => {
                  setMatchingActiveTab("student");
                  setSelectedItem(null);
                  setExcludedStudentIds([]);
                  setExcludedTeacherIds([]);
                }}
              />
              <TabButton
                label="선생님"
                isActive={matchingActiveTab === "teacher"}
                onClick={() => {
                  setMatchingActiveTab("teacher");
                  setSelectedItem(null);
                  setExcludedStudentIds([]);
                  setExcludedTeacherIds([]);
                }}
              />
            </div>
          </DialogHeader>
          
          <div className="flex-1 flex flex-col gap-6 overflow-hidden pt-2 min-h-0">
            <div className={`flex-1 min-h-0 overflow-hidden ${selectedItem ? "max-h-[50%]" : ""}`}>
              <FindClassList
                key={`${matchingActiveTab}-${refreshKey}`}
                activeTab={matchingActiveTab}
                onSelect={(item) => setSelectedItem(item)}
                selectedItemId={selectedItem?.id}
                excludedStudentIds={excludedStudentIds}
                excludedTeacherIds={excludedTeacherIds}
              />
            </div>
            {selectedItem && (
              <div className="flex-1 min-h-0 overflow-hidden" key={`${selectedItem.type}-${selectedItem.id}`}>
                <RestClassList 
                  selectedItem={selectedItem}
                  activeTab={matchingActiveTab}
                  onClassSelect={(classItem) => {
                    setSelectedClass(classItem);
                    setIsConfirmModalOpen(true);
                  }}
                />
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* 매칭 확인 모달 */}
      <MatchingConfirmModal
        open={isConfirmModalOpen}
        onOpenChange={setIsConfirmModalOpen}
        onConfirm={handleConfirm}
        selectedPerson={selectedItem}
        selectedClass={selectedClass}
        activeTab={matchingActiveTab}
      />

      {/* Alert */}
      <Alert
        open={alertOpen}
        onOpenChange={setAlertOpen}
        type={alertType}
        message={alertMessage}
      />
    </>
  );
}
