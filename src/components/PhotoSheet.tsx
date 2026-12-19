import { useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useT, useLang } from '../lib/i18n'
import { searchFoods, nutrition, type Food } from '../lib/foods'
import { Icon } from './Icon'

type AiItem = { name: string; tamil?: string; portion: string; grams: number; kcal: number; protein_g: number; carbs_g: number; fat_g: number; confidence: number }
type Row = { ai: AiItem; on: boolean; mult: number; match: Food | null; useMatch: boolean; matchQty: number }
export type PhotoLog = { name: string; unit: string; qty: number; grams: number; kcal: number; p: number; c: number; f: number; fib: number; ref: string }

// Shrink the photo before upload: faster on mobile data and within the free API limits
async function shrink(file: File, max = 1024): Promise<{ b64: string; url: string }> {
  const bmp = await createImageBitmap(file)
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s)
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
  const url = c.toDataURL('image/jpeg', 0.82)
  return { b64: url.split(',')[1], url }
}

// Guess how many of the list's units the photo portion is, e.g. "3 idli" → 3
const leadingNumber = (s: string) => { const m = s.match(/^\s*(\d+(\.\d+)?)/); return m ? +m[1] : 1 }

export default function PhotoSheet({ onClose, onAdd }: { onClose: () => void; onAdd: (items: PhotoLog[]) => Promise<void> }) {
  const t = useT()
  const ta = useLang() === 'ta'
  const input = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [rows, setRows] = useState<Row[] | null>(null)
  const [note, setNote] = useState('')
  const [hint, setHint] = useState('')
  const [file, setFile] = useState<File | null>(null)

  async function analyse(f: File) {
    setBusy(true); setErr(''); setRows(null); setNote('')
    try {
      const { b64, url } = await shrink(f)
      setPreview(url)
      const { data, error } = await supabase.functions.invoke('nalam-photo', { body: { image: b64, mime: 'image/jpeg', hint } })
      if (error) {
        let msg = error.message
        try { const j = await (error as { context?: Response }).context?.json(); if (j?.message) msg = j.message } catch { /* ignore */ }
        throw new Error(msg)
      }
      const items: AiItem[] = data.items ?? []
      setNote(data.note ?? '')
      setRows(items.map((ai) => {
        const m = searchFoods(ai.name, [], 5).find((x) => x.source === 'nalam') ?? null
        return { ai, on: true, mult: 1, match: m, useMatch: false, matchQty: leadingNumber(ai.portion) }
      }))
    } catch (e) {
      setErr((e as Error).message || 'Something went wrong')
    }
    setBusy(false)
  }

  const value = (r: Row) => {
    if (r.useMatch && r.match) {
      const n = nutrition(r.match, 0, r.matchQty * r.mult)
      return { kcal: n.kcal, p: n.p, c: n.c, f: n.f, fib: n.fib, grams: n.grams }
    }
    const m = r.mult
    return { kcal: r.ai.kcal * m, p: r.ai.protein_g * m, c: r.ai.carbs_g * m, f: r.ai.fat_g * m, fib: 0, grams: r.ai.grams * m }
  }
  const upd = (i: number, patch: Partial<Row>) => setRows((rs) => rs!.map((r, j) => (j === i ? { ...r, ...patch } : r)))
  const total = (rows ?? []).filter((r) => r.on).reduce((s, r) => s + value(r).kcal, 0)

  async function save() {
    const logs: PhotoLog[] = rows!.filter((r) => r.on).map((r) => {
      const v = value(r)
      const useM = r.useMatch && r.match
      return {
        name: useM ? r.match!.name : r.ai.name + ' (photo)',
        unit: useM ? r.match!.units[0].label : r.ai.portion,
        qty: useM ? r.matchQty * r.mult : r.mult,
        grams: v.grams, kcal: v.kcal, p: v.p, c: v.c, f: v.f, fib: v.fib,
        ref: useM ? r.match!.ref : 'p:' + r.ai.name,
      }
    })
    setBusy(true)
    await onAdd(logs)
    setBusy(false)
  }

  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <h3>{ta ? 'புகைப்படம் மூலம் கலோரி' : 'Photo calories'}</h3>
        <input ref={input} type="file" accept="image/*" capture="environment" hidden
          onChange={(e) => { const f = e.target.files?.[0]; if (f) { setFile(f); analyse(f) } e.target.value = '' }} />

        {!preview && (
          <>
            <p className="muted small">{ta ? 'தட்டை மேலிருந்து, நல்ல வெளிச்சத்தில் படம் எடுங்கள்.' : 'Shoot the plate from above in good light. Include the whole plate or leaf.'}</p>
            <label>{ta ? 'குறிப்பு (விருப்பம்)' : 'Hint (optional)'}<input value={hint} onChange={(e) => setHint(e.target.value)} placeholder={ta ? 'எ.கா. மீன் குழம்பு, 2 கரண்டி சாதம்' : 'e.g. fish kuzhambu, 2 ladles rice'} /></label>
            <div className="row gap">
              <button className="btn primary grow" onClick={() => input.current?.click()}><Icon name="camera" size={18} /> {ta ? 'படம் எடு / தேர்வு செய்' : 'Take or choose photo'}</button>
            </div>
          </>
        )}

        {preview && <img src={preview} className="photo-preview" alt="" />}
        {busy && !rows && <div className="scanning"><span className="dot" /><span className="dot" /><span className="dot" /> {ta ? 'உணவைப் பார்க்கிறது…' : 'Looking at your food…'}</div>}
        {err && <><p className="note">{err}</p>{file && <button className="link" onClick={() => analyse(file)}>{ta ? 'மீண்டும் முயற்சி' : 'Try again'}</button>}</>}
        {note && <p className="muted small">{note}</p>}

        {rows && rows.length > 0 && (
          <>
            <p className="muted small">{ta ? 'இவை மதிப்பீடுகள் – அளவைச் சரிசெய்யுங்கள்.' : 'These are estimates. Untick or adjust anything that looks off.'}</p>
            {rows.map((r, i) => {
              const v = value(r)
              return (
                <div key={i} className={'ai-item' + (r.on ? '' : ' off')}>
                  <div className="ai-top">
                    <label className="tick"><input type="checkbox" checked={r.on} onChange={(e) => upd(i, { on: e.target.checked })} />
                      <span><b>{ta && r.ai.tamil ? r.ai.tamil : r.ai.name}</b><span className="muted small"> · {r.useMatch && r.match ? `${+(r.matchQty * r.mult).toFixed(2)} × ${r.match.units[0].label}` : r.ai.portion}</span></span>
                    </label>
                    <b className="ai-kcal">{Math.round(v.kcal)}</b>
                  </div>
                  <div className="pills">
                    {[0.5, 1, 1.5, 2].map((m) => <button key={m} className={'pill' + (r.mult === m ? ' on' : '')} onClick={() => upd(i, { mult: m })}>{m}×</button>)}
                    {r.ai.confidence < 0.5 && <span className="pill warn">{ta ? 'உறுதியில்லை' : 'unsure'}</span>}
                  </div>
                  {r.match && (
                    <button className={'match' + (r.useMatch ? ' on' : '')} onClick={() => upd(i, { useMatch: !r.useMatch })}>
                      {r.useMatch ? '✓ ' : ''}{ta ? 'நலம் பட்டியல் மதிப்பைப் பயன்படுத்து' : 'Use Nalam list value'}: {ta && r.match.ta ? r.match.ta : r.match.name} – {Math.round(nutrition(r.match, 0, 1).kcal)} kcal / {r.match.units[0].label}
                    </button>
                  )}
                </div>
              )
            })}
            <div className="big-kcal">{Math.round(total)} <small>kcal</small></div>
            <div className="row gap">
              <button className="btn ghost" onClick={() => input.current?.click()}>{ta ? 'மறு படம்' : 'Retake'}</button>
              <button className="btn primary grow" disabled={busy || !rows.some((r) => r.on)} onClick={save}>{t('Add')}</button>
            </div>
          </>
        )}
        {rows && rows.length === 0 && <button className="btn ghost wide" onClick={() => input.current?.click()}>{ta ? 'மறு படம்' : 'Retake'}</button>}
      </div>
    </div>
  )
}
