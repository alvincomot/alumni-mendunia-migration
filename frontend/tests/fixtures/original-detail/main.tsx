import React from 'react'
import { createRoot } from 'react-dom/client'
import AlumniDetailPage from '@/app/dashboard/alumni/[id]/page'
import { DashboardSidebar } from '@/components/dashboard-sidebar'
import { DashboardIcon } from '@/components/dashboard-icon'
import { ToastProvider } from '@/components/ui/toast'
import { record, user } from 'virtual:fixture-data'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-500.css'
import '@fontsource/inter/latin-600.css'
import '@fontsource/inter/latin-700.css'
import '@fontsource/plus-jakarta-sans/latin-600.css'
import '@fontsource/plus-jakarta-sans/latin-700.css'
import 'virtual:source-css'

function initials(name: string) {
  return name.split(/\s+/u).filter(Boolean).slice(0, 2).map(part => part[0]?.toUpperCase()).join('')
}

async function start() {
  const content = await AlumniDetailPage({
    params: Promise.resolve({ id: record.id }),
    searchParams: Promise.resolve({}),
  })
  createRoot(document.getElementById('root')!).render(
    <ToastProvider><div className="min-h-svh bg-[#F7F9FB] text-[#191C1E] lg:fixed lg:inset-0 lg:overflow-hidden">
      <DashboardSidebar role="petugas_sekolah" />
      <div className="min-w-0 lg:ml-72 lg:flex lg:h-dvh lg:flex-col lg:overflow-hidden">
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b bg-card px-4 sm:px-6">
          <div className="w-11 shrink-0 lg:hidden" aria-hidden="true" />
          <form role="search" className="relative mr-auto w-full min-w-0 max-w-sm">
            <label htmlFor="dashboard-search" className="sr-only">Cari data alumni</label>
            <DashboardIcon name="search" className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-[#444653]" />
            <input id="dashboard-search" type="search" placeholder="Cari data alumni..." className="form-control pl-11 pr-3" />
          </form>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <div className="hidden items-center gap-2 border-r border-[#C4C5D5]/60 pr-3 xl:flex">
              <span className="flex size-9 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">{initials(user.full_name)}</span>
              <span className="min-w-0 max-w-44"><span className="block truncate text-sm font-semibold text-[#191C1E]">{user.full_name}</span><span className="block truncate text-xs text-[#6B6D7A]">{user.school_name}</span></span>
            </div>
            <button type="button" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-input bg-white px-3 py-2 text-sm font-semibold leading-5 text-foreground">Keluar</button>
          </div>
        </header>
        <main id="main-content" className="min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain"><div className="w-full px-4 py-5 sm:px-6 sm:py-6">{content}</div></main>
      </div>
    </div></ToastProvider>,
  )
}

void start()
