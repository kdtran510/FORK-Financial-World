import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './style.css'
import './components/ui/fernwood.css'
import './components/ui/diegetic.css'

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
