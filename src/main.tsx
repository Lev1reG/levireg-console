import ReactDOM from 'react-dom/client'
import { RouterProvider } from '@tanstack/react-router'
import { getRouter } from './router'

// A deploy prunes old chunks, so a tab left open across one fails to lazy-load a
// route. Reload once to pick up the new build; the flag stops a reload loop.
const STALE_KEY = 'reloaded-for-stale-chunk'
window.addEventListener('vite:preloadError', () => {
  if (sessionStorage.getItem(STALE_KEY)) return
  sessionStorage.setItem(STALE_KEY, '1')
  window.location.reload()
})
setTimeout(() => sessionStorage.removeItem(STALE_KEY), 10_000)

const router = getRouter()

const rootElement = document.getElementById('app')!

if (!rootElement.innerHTML) {
  const root = ReactDOM.createRoot(rootElement)
  root.render(<RouterProvider router={router} />)
}
