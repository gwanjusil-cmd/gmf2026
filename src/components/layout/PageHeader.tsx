import { ArrowLeft, Maximize, Minimize } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../ui/Button'
import { isFullscreen, toggleFullscreen } from '../../utils/fullscreen'
import { useEffect, useState } from 'react'

interface PageHeaderProps {
  title: string
  subtitle?: string
}

export function PageHeader({ title, subtitle }: PageHeaderProps) {
  const navigate = useNavigate()
  const [full, setFull] = useState(isFullscreen())

  useEffect(() => {
    const onChange = () => setFull(isFullscreen())
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  return (
    <header className="flex items-center justify-between border-b border-gold/20 px-8 py-5">
      <div className="flex items-center gap-4">
        <Button variant="ghost" className="px-3 py-2 text-base" onClick={() => navigate('/')} icon={<ArrowLeft size={18} />}>
          메인
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-wide text-gold">{title}</h1>
          {subtitle ? <p className="text-sm text-muted">{subtitle}</p> : null}
        </div>
      </div>
      <Button
        variant="ghost"
        className="px-3 py-2 text-base"
        onClick={() => void toggleFullscreen()}
        icon={full ? <Minimize size={18} /> : <Maximize size={18} />}
      >
        전체 화면
      </Button>
    </header>
  )
}
