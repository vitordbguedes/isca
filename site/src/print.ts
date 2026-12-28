import { createWorker, OEM, PSM } from 'tesseract.js'

/**
 * Lê o texto de um print dentro do navegador. O leitor e o dicionário vêm do próprio site,
 * e só são baixados quando alguém escolhe uma imagem.
 */
export async function textoDoPrint(imagem: File | Blob, andamento: (parte: number) => void): Promise<string> {
  const base = new URL('./ocr/', document.baseURI).href
  const pronto = await fetch(`${base}worker.min.js`, { method: 'HEAD' }).then((r) => r.ok).catch(() => false)
  if (!pronto) throw new Error('ocr ausente')
  const w = await createWorker('por', OEM.LSTM_ONLY, {
    workerPath: `${base}worker.min.js`, corePath: base, langPath: base, gzip: true, workerBlobURL: false,
    logger: (m) => { if (m.status === 'recognizing text') andamento(m.progress) },
  })
  try {
    await w.setParameters({ tessedit_pageseg_mode: PSM.AUTO })
    const { data } = await w.recognize(imagem)
    return arrumar(data.text)
  } finally {
    await w.terminate()
  }
}

/** Tira o que é da tela e não da mensagem: hora, "visto", operadora, bateria. */
export function arrumar(t: string): string {
  return t.split('\n').map((l) => l.trim()).filter((l) => l.length > 1 && !/^\d{1,2}:\d{2}\b.{0,12}$/.test(l) && !/^(?:hoje|ontem|mensagem|sms|rcs|visto|online|digite uma mensagem|mensagem de texto)\b.{0,24}$/i.test(l) && /[a-z]{2}/i.test(l)).join(' ').replace(/\s+/g, ' ').replace(/\s\d{1,2}:\d{2}\s*(?:[✓√vV/]{1,3})?$/g, '').trim()
}
