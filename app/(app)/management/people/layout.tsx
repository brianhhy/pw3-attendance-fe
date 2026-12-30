export default function PeopleManagementLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-gradient-background className="h-full flex flex-col overflow-hidden">
      <div className="flex-1 p-6 overflow-y-auto scrollbar-none">
        {children}
      </div>
    </div>
  );
}
