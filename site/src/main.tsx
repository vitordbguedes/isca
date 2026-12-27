import '@fontsource-variable/atkinson-hyperlegible-next/wght.css'
import '@fontsource-variable/atkinson-hyperlegible-mono/wght.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './estilo.css'
import { App } from './App.tsx'
import { ProvedorLingua } from './lingua.tsx'

createRoot(document.getElementById('raiz') as HTMLElement).render(
  <StrictMode>
    <ProvedorLingua>
      <App />
    </ProvedorLingua>
  </StrictMode>,
)

if ('serviceWorker' in navigator && import.meta.env.PROD) void navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => undefined)
