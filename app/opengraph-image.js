import { ImageResponse } from 'next/og'

export const alt = 'Rextone HRMS'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

// Link-preview image (Slack, WhatsApp, etc.) in the brand red gradient.
export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 36, color: '#fff', background: 'linear-gradient(45deg, #F31E26, #8D1116)' }}>
        <div style={{ width: 150, height: 150, borderRadius: 34, background: '#fff', color: '#d4181f', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 104, fontWeight: 800 }}>R</div>
        <div style={{ fontSize: 88, fontWeight: 800, letterSpacing: -2 }}>Rextone HRMS</div>
        <div style={{ fontSize: 36, opacity: 0.85 }}>Leave · Attendance · Holidays</div>
      </div>
    ),
    size,
  )
}
