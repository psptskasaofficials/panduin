import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import './index.css'
import App from './App.tsx'
import ManageApp from './manage/ManageApp'

const isManageSurface = window.location.hostname === 'manage.kitapandu.id' || window.location.pathname.startsWith('/manage')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isManageSurface ? <ManageApp /> : <App />}
  </StrictMode>,
)
