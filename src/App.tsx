import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppProvider, useAppData } from './store/AppContext'
import { isPublicStoryOnly } from './utils/publicStoryOnly'
import { AudiencePage } from './pages/AudiencePage'
import { GamePage } from './pages/GamePage'
import { MainPage } from './pages/MainPage'
import { MusicAudiencePage } from './pages/MusicAudiencePage'
import { MusicGamePage } from './pages/MusicGamePage'
import { MusicPage } from './pages/MusicPage'
import { TmiAudiencePage } from './pages/TmiAudiencePage'
import { TmiGamePage } from './pages/TmiGamePage'
import { TmiPage } from './pages/TmiPage'
import { UnpluggedWritePage } from './pages/UnpluggedWritePage'
import { HostStoryGate } from './components/host/HostStoryGate'
import { PersonsPage } from './pages/PersonsPage'
import { ResultsPage } from './pages/ResultsPage'
import { SettingsPage } from './pages/SettingsPage'
import { TeamsPage } from './pages/TeamsPage'

function HostRoutes() {
  const { ready, loadError } = useAppData()
  if (loadError) {
    return (
      <div className="flex h-screen items-center justify-center bg-ink text-2xl text-gold">
        {loadError}
      </div>
    )
  }
  if (!ready) {
    return (
      <div className="flex h-screen items-center justify-center bg-ink text-2xl text-gold">
        데이터를 불러오는 중입니다...
      </div>
    )
  }
  return (
    <Routes>
      <Route path="/" element={<MainPage />} />
      <Route path="/persons" element={<PersonsPage />} />
      <Route path="/teams" element={<TeamsPage />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route path="/game" element={<GamePage />} />
      <Route path="/music" element={<MusicGamePage />} />
      <Route path="/tracks" element={<MusicPage />} />
      <Route
        path="/tmi-quiz"
        element={
          <HostStoryGate title="올해의 TMI 퀴즈">
            <TmiGamePage />
          </HostStoryGate>
        }
      />
      <Route
        path="/tmi"
        element={
          <HostStoryGate title="TMI 관리">
            <TmiPage />
          </HostStoryGate>
        }
      />
      <Route path="/unplugged" element={<UnpluggedWritePage />} />
      <Route path="/results" element={<ResultsPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  if (isPublicStoryOnly()) {
    return (
      <AppProvider>
        <UnpluggedWritePage />
      </AppProvider>
    )
  }

  return (
    <HashRouter>
      <Routes>
        <Route path="/audience" element={<AudiencePage />} />
        <Route path="/music-audience" element={<MusicAudiencePage />} />
        <Route path="/tmi-audience" element={<TmiAudiencePage />} />
        <Route
          path="*"
          element={
            <AppProvider>
              <HostRoutes />
            </AppProvider>
          }
        />
      </Routes>
    </HashRouter>
  )
}
