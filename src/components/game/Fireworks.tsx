import { useEffect, useRef } from 'react'

export function Fireworks({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!active) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const resize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }
    resize()

    type Particle = { x: number; y: number; vx: number; vy: number; life: number; color: string }
    const particles: Particle[] = []
    const colors = ['#d4af37', '#f4efe4', '#c41e3a', '#e8d48b']

    const burst = () => {
      const x = canvas.width * (0.2 + Math.random() * 0.6)
      const y = canvas.height * (0.15 + Math.random() * 0.35)
      for (let i = 0; i < 42; i += 1) {
        const angle = (Math.PI * 2 * i) / 42
        const speed = 2 + Math.random() * 4
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 1,
          color: colors[i % colors.length],
        })
      }
    }

    burst()
    const interval = window.setInterval(burst, 700)
    let frame = 0
    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      for (const particle of particles) {
        particle.x += particle.vx
        particle.y += particle.vy
        particle.vy += 0.04
        particle.life -= 0.012
        ctx.globalAlpha = Math.max(0, particle.life)
        ctx.fillStyle = particle.color
        ctx.beginPath()
        ctx.arc(particle.x, particle.y, 3, 0, Math.PI * 2)
        ctx.fill()
      }
      for (let i = particles.length - 1; i >= 0; i -= 1) {
        if (particles[i].life <= 0) particles.splice(i, 1)
      }
      ctx.globalAlpha = 1
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    window.addEventListener('resize', resize)
    return () => {
      window.clearInterval(interval)
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
    }
  }, [active])

  if (!active) return null
  return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-20" />
}
