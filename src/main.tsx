import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { StagePage } from './StagePage'
import './styles.css'

const isStage = new URLSearchParams(window.location.search).has('stage')

createRoot(document.getElementById('root')!).render(
  <StrictMode>{isStage ? <StagePage /> : <App />}</StrictMode>,
)
