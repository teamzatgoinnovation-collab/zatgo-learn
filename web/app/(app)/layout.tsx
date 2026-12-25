import Nav from '@/components/Nav';
import TopBar from '@/components/TopBar';
import SideBar from '@/components/SideBar';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="app-shell">
      <TopBar />
      <SideBar />
      <div className="app-main">{children}</div>
      <Nav />
    </div>
  );
}
