import react from '@vitejs/plugin-react'
import { cpSync, existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig, type Plugin } from 'vite'

/** Copia o leitor de print para site/public/ocr. Sem esses arquivos a página mostra o aviso já escrito. */
function ocrLocal(): Plugin {
  const raiz = join(import.meta.dirname, '..')
  const dest = join(import.meta.dirname, 'public/ocr')
  const copiar = () => {
    mkdirSync(dest, { recursive: true })
    const pares: [string, string][] = [
      [join(raiz, 'node_modules/tesseract.js/dist/worker.min.js'), join(dest, 'worker.min.js')],
      [join(raiz, 'node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js'), join(dest, 'tesseract-core-lstm.wasm.js')],
      [join(raiz, 'node_modules/tesseract.js-core/tesseract-core-simd-lstm.wasm.js'), join(dest, 'tesseract-core-simd-lstm.wasm.js')],
      [join(raiz, 'node_modules/tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js'), join(dest, 'tesseract-core-relaxedsimd-lstm.wasm.js')],
      [join(raiz, 'node_modules/@tesseract.js-data/por/4.0.0_best_int/por.traineddata.gz'), join(dest, 'por.traineddata.gz')],
    ]
    for (const [de, para] of pares) if (existsSync(de)) cpSync(de, para)
  }
  return { name: 'isca-ocr', buildStart: copiar, configureServer: copiar }
}

export default defineConfig({
  root: import.meta.dirname,
  // Caminho relativo: o mesmo build roda em /isca/ e dentro do portfólio.
  base: './',
  plugins: [react(), ocrLocal()],
  build: { outDir: 'dist', emptyOutDir: true, target: 'es2022', sourcemap: false },
})
