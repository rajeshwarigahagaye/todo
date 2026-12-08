import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ClerkProvider } from '@clerk/clerk-react'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'

const clerkPublishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY
const hasPublishableKey = /^pk_(test|live)_/.test(clerkPublishableKey || '')

function ClerkConfigurationRequired() {
  return (
    <main className="clerk-setup-required">
      <div>
        <span className="setup-heart">♡</span>
        <p className="auth-eyebrow">ONE LITTLE SETUP STEP</p>
        <h1>Connect your Clerk account</h1>
        <p>
          Add your Clerk publishable key as <code>VITE_CLERK_PUBLISHABLE_KEY</code> in a
          local <code>.env</code> file, then restart the dev server. See <code>.env.example</code>
          for the required variable name.
        </p>
        <a href="https://dashboard.clerk.com/" target="_blank" rel="noreferrer">Open Clerk Dashboard</a>
      </div>
    </main>
  )
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {hasPublishableKey ? (
      <ClerkProvider
        publishableKey={clerkPublishableKey}
        afterSignOutUrl="/sign-in"
        localization={{
          signIn: { start: { title: 'Sign in to To-Do', titleCombined: 'Sign in to To-Do' } },
          signUp: { start: { title: 'Create your To-Do account', titleCombined: 'Create your To-Do account' } },
        }}
      >
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </ClerkProvider>
    ) : (
      <ClerkConfigurationRequired />
    )}
  </StrictMode>,
)
