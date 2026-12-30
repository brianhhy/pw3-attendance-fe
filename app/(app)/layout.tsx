import Header from "@/app/(shared)/(components)/Header";
import Sidebar from "@/app/(shared)/(components)/Sidebar";
import AuthSession from "@/app/(shared)/(components)/AuthSession";
import styles from "./layout.module.css";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthSession>
      <div className={`${styles.shell} flex h-full`}>
        {/* Sidebar */}
        <Sidebar />

        {/* Right: Header + Main */}
        <div className="flex flex-col flex-1 overflow-hidden">
          <Header />
          <main className="flex-1 overflow-y-auto scrollbar-transparent-track">
            {children}
          </main>
        </div>
      </div>
    </AuthSession>
  );
}
