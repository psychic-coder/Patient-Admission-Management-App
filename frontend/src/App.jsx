import { BrowserRouter, Link, Route, Routes } from "react-router-dom";

import PatientFormPage from "./pages/PatientFormPage.jsx";
import PatientListPage from "./pages/PatientListPage.jsx";

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-slate-50 text-ink">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex h-[76px] max-w-6xl items-center px-5 sm:px-8">
            <Link
              to="/"
              className="flex items-center gap-3 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-50 text-brand">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  className="h-6 w-6"
                >
                  <path
                    d="M12 5v14M5 12h14"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              <span className="text-lg font-bold tracking-tight text-ink">
                Patient Admission Manager
              </span>
            </Link>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-5 py-9 sm:px-8 sm:py-12">
          <Routes>
            <Route path="/" element={<PatientListPage />} />
            <Route path="/patients/new" element={<PatientFormPage />} />
            <Route path="/patients/:id/edit" element={<PatientFormPage />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
