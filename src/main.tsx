import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import './index.css'
import App from './App.tsx'
import { useAuthStore } from './store/authStore'
import { useChatStore } from './store/chatStore'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
})

// Several people may use one computer: when the account changes, nothing of
// the person before may stay on the screen.
useAuthStore.subscribe((now, before) => {
  if (now.user?.id === before.user?.id) return
  queryClient.clear()
  useChatStore.setState(useChatStore.getInitialState())
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)
