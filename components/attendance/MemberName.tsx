import FaceImageHoverPreview from "@/app/(shared)/(components)/FaceImageHoverPreview";
import type { Person } from "./rosterData";

interface Props {
  person: Person;
  type: "student" | "teacher";
  preview?: boolean;
  className?: string;
}

// 미리보기의 예시 명단에는 사진이 없으므로 이름만 보여준다.
export default function MemberName({ person, type, preview, className }: Props) {
  return preview ? <span className={className}>{person.name}</span> : (
    <FaceImageHoverPreview
      className={className} type={type} id={person.id} name={person.name}
      hasFaceImage={person.hasFaceImage}
    />
  );
}
