import { useEffect, useRef, useState } from 'react'
import { useT, useLang } from '../lib/i18n'

type Detector = { detect: (v: HTMLVideoElement) => Promise<{ rawValue: string }[]> }

export default function Scanner({ onCode, onClose }: { onCode: (c: string) => void; onClose: () => void }) {
  const t = useT()
  const lang = useLang()
  const video = useRef<HTMLVideoElement>(null)
  const [manual, setManual] = useState('')
  const [supported, setSupported] = useState(true)

  useEffect(() => {
    const BD = (window as unknown as { BarcodeDetector?: new (o: object) => Detector }).BarcodeDetector
    if (!BD || !navigator.mediaDevices) { setSupported(false); return }
    let stream: MediaStream | null = null
    let stop = false
    const det = new BD({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] })
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(async (s) => {
      stream = s
      if (!video.current) return
      video.current.srcObject = s
      await video.current.play()
      const tick = async () => {
        if (stop || !video.current) return
        try {
          const r = await det.detect(video.current)
          if (r[0]?.rawValue) { stop = true; onCode(r[0].rawValue); return }
        } catch { /* keep trying */ }
        setTimeout(tick, 250)
      }
      tick()
    }).catch(() => setSupported(false))
    return () => { stop = true; stream?.getTracks().forEach((x) => x.stop()) }
  }, [onCode])

  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <h3>{t('Scan barcode')}</h3>
        {supported ? <video ref={video} className="scan-video" playsInline muted /> :
          <p className="muted small">{lang === 'ta' ? 'இந்த உலாவியில் கேமரா ஸ்கேன் இல்லை. எண்ணைத் தட்டச்சு செய்யவும்.' : "This browser can't scan with the camera (iPhone Safari). Type the number under the barcode instead."}</p>}
        <div className="row gap">
          <input className="grow" inputMode="numeric" placeholder="8901234567890" value={manual} onChange={(e) => setManual(e.target.value.replace(/\D/g, ''))} />
          <button className="btn primary" disabled={manual.length < 8} onClick={() => onCode(manual)}>{t('Search')}</button>
        </div>
      </div>
    </div>
  )
}
