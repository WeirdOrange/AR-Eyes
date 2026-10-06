import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import "tailwindcss";

(window as unknown as { process: { env: Record<string, string | undefined> } }).process = {
    env: {},
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
      <App />
  </StrictMode>,
)
