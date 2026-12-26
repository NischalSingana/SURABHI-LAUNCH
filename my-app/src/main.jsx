import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// three pages: / is the fest launch; /trailer and /registrations are only loaded when opened
const TrailerPage = lazy(() => import('./trailer/TrailerPage.jsx'))
const RegistrationsPage = lazy(() => import('./registrations/RegistrationsPage.jsx'))
const pages = { trailer: TrailerPage, registrations: RegistrationsPage }
const Page = pages[window.location.pathname.split('/')[1]]

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {Page ? <Suspense fallback={null}><Page /></Suspense> : <App />}
  </StrictMode>,
)
