import { GeistSans } from "geist/font/sans";
import { Database } from "lucide-react";
import "./globals.css";

export const metadata = { title: "FileSure | Company Search Demo" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={GeistSans.className}>
      <body>
        <header>
          <div className="wrap">
            <strong>
              <svg
                width="32"
                height="34"
                viewBox="0 0 32 34"
                aria-hidden="true"
              >
                <path fill="#205ce4" d="M2 4Q2 1 5 1H31L25 9H10V28L2 33Z" />
                <path fill="#5796ff" d="M13 12H26L20 20H13Z" />
              </svg>
              FileSure
            </strong>
            <span className="product">Company Search</span>
            <span className="demo">
              <Database size={15} />
              Demo dataset
            </span>
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}
