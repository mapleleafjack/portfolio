import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { isTextRoute, isWebGLAvailable } from './utils/webgl'

// Without WebGL the 3D home scene cannot start: leave the static fallback
// from index.html in place on 3D routes and boot React only for text routes.
if (isWebGLAvailable() || isTextRoute(window.location.pathname)) {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
