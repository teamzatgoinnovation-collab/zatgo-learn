import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'ZatGo Learn', description: 'Learn skills and prepare for exams' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: "try{document.documentElement.dataset.theme=localStorage.getItem('zl_theme')||'light'}catch(e){}" }} />
        {children}
      </body>
    </html>
  );
}
