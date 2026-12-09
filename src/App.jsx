import { useCallback, useEffect, useRef, useState } from 'react'
import api from './api'
import AuthPage, { AuthProcessingOverlay } from './components/AuthPage'
import CampaignsPage from './components/CampaignsPage'
import ContactUsPage from './components/ContactUsPage'
import ContactsPage from './components/ContactsPage'
import DashboardPage from './components/DashboardPage'
import EmailVerificationBanner from './components/EmailVerificationBanner'
import LandingPage from './components/LandingPage'
import TestSmsPage from './components/TestSmsPage'
import WalletPage from './components/WalletPage'
import { getErrorMessage, navigation } from './components/utils'
import './App.css'

const authErrorMessages = {
  admin_account_requires_password: 'Administrator accounts must sign in through the admin portal.',
  provider_not_configured: 'This sign-in provider is not set up yet. Use email sign-in or try again later.',
  verified_email_required: 'This provider did not share an email address. Check its permissions or use email sign-in.',
  account_link_conflict: 'That provider account is already connected to another account.',
  provider_sign_in_failed: 'Social sign-in did not complete. Please try again.',
}

function App() {
  const [token, setToken] = useState(() => {
    const params = new URLSearchParams(window.location.search)
    const authLink = ['reset_token', 'oauth_code', 'auth_error']
      .some((parameter) => params.has(parameter))
    if (authLink) {
      sessionStorage.removeItem('sms_token')
      sessionStorage.removeItem('sms_user')
      return ''
    }

    return sessionStorage.getItem('sms_token') || ''
  })
  const [authMode, setAuthMode] = useState(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.has('reset_token')) return 'reset'
    if (params.has('verify_token') || params.has('oauth_code') || params.has('auth_error')) return 'login'
    return null
  })
  const [oauthProcessing, setOauthProcessing] = useState(() => (
    new URLSearchParams(window.location.search).has('oauth_code')
  ))
  const [resetToken] = useState(() => new URLSearchParams(window.location.search).get('reset_token') || '')
  const [socialSignup, setSocialSignup] = useState(null)
  const [authEmail, setAuthEmail] = useState('')
  const [authNotice, setAuthNotice] = useState('')
  const [authError, setAuthError] = useState(() => {
    const oauthError = new URLSearchParams(window.location.search).get('auth_error')
    return authErrorMessages[oauthError] || ''
  })
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem('sms_user') || 'null')
    } catch {
      return null
    }
  })
  const [activePage, setActivePage] = useState(() => (
    new URLSearchParams(window.location.search).has('payment_status') ? 'wallet' : 'dashboard'
  ))
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(() => Boolean(sessionStorage.getItem('sms_token')))
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const campaignDraftSaverRef = useRef(null)

  useEffect(() => {
    localStorage.removeItem('sms_token')
    localStorage.removeItem('sms_user')
  }, [])

  const signOutAfterIdle = useCallback(async () => {
    let savedDraft = null
    let saveError = null

    try {
      if (campaignDraftSaverRef.current) {
        savedDraft = await campaignDraftSaverRef.current()
      }
    } catch (requestError) {
      saveError = requestError
    }

    sessionStorage.removeItem('sms_token')
    sessionStorage.removeItem('sms_user')
    setAuthEmail(user?.email || '')
    setAuthError(saveError ? `Your campaign draft could not be saved: ${getErrorMessage(saveError)}` : '')
    setAuthNotice(savedDraft
      ? `You were signed out after 5 minutes of inactivity. “${savedDraft.name}” was saved to your campaigns as a draft.`
      : 'You were signed out after 5 minutes of inactivity.')
    setToken('')
    setUser(null)
    setData(null)
    setActivePage('dashboard')
    setAuthMode('login')
  }, [user?.email])

  useEffect(() => {
    if (!token) return undefined

    let timeoutId
    let lastMouseMove = 0
    let expired = false

    const resetIdleTimer = () => {
      if (expired) return
      window.clearTimeout(timeoutId)
      timeoutId = window.setTimeout(() => {
        expired = true
        signOutAfterIdle()
      }, 5 * 60 * 1000)
    }
    const handleMouseMove = () => {
      const now = Date.now()
      if (now - lastMouseMove < 1000) return
      lastMouseMove = now
      resetIdleTimer()
    }
    const activityEvents = ['pointerdown', 'keydown', 'input', 'scroll', 'wheel', 'touchstart']

    activityEvents.forEach((eventName) => {
      window.addEventListener(eventName, resetIdleTimer, { passive: true })
    })
    window.addEventListener('mousemove', handleMouseMove, { passive: true })
    resetIdleTimer()

    return () => {
      window.clearTimeout(timeoutId)
      activityEvents.forEach((eventName) => {
        window.removeEventListener(eventName, resetIdleTimer)
      })
      window.removeEventListener('mousemove', handleMouseMove)
    }
  }, [signOutAfterIdle, token])

  const loadPage = useCallback(async () => {
    if (!token) return null
    if (activePage === 'dashboard') {
      const { data: dashboard } = await api.get('/dashboard')
      const [wallet, transactions] = dashboard.emailVerified
        ? await Promise.all([
          api.get('/wallet/balance'),
          api.get('/wallet/transactions', { params: { page: 1 } }),
        ])
        : [null, null]
      return {
        dashboard,
        wallet: wallet?.data || null,
        walletTransactions: transactions?.data.transactions || [],
      }
    }
    if (activePage === 'contacts') {
      const response = await api.get('/contacts')
      return response.data
    }
    if (activePage === 'campaigns') {
      const [campaigns, contacts] = await Promise.all([api.get('/campaigns'), api.get('/contacts')])
      return { campaigns: campaigns.data.campaigns, contacts: contacts.data.contacts }
    }
    if (activePage === 'test-sms') return null
    const response = await api.get('/wallet/balance')
    return response.data
  }, [activePage, token])

  const handleLoadError = useCallback((requestError) => {
      if (requestError.response?.status === 401) {
        sessionStorage.removeItem('sms_token')
        sessionStorage.removeItem('sms_user')
        setToken('')
        setUser(null)
      } else {
        setError(getErrorMessage(requestError))
      }
  }, [])

  useEffect(() => {
    let current = true
    loadPage()
      .then((pageData) => {
        if (current && pageData) {
          setData(pageData)
          setError('')
          if (typeof pageData.dashboard?.emailVerified === 'boolean') {
            setUser((currentUser) => {
              if (currentUser?.emailVerified === pageData.dashboard.emailVerified) {
                return currentUser
              }

              const nextUser = {
                ...(currentUser || {}),
                emailVerified: pageData.dashboard.emailVerified,
              }
              sessionStorage.setItem('sms_user', JSON.stringify(nextUser))
              return nextUser
            })
          }
        }
      })
      .catch((requestError) => {
        if (current) handleLoadError(requestError)
      })
      .finally(() => {
        if (current) setLoading(false)
      })
    return () => {
      current = false
    }
  }, [handleLoadError, loadPage])

  const fetchPage = useCallback(async () => {
    if (!token) return
    setLoading(true)
    setError('')
    try {
      setData(await loadPage())
    } catch (requestError) {
      handleLoadError(requestError)
    } finally {
      setLoading(false)
    }
  }, [handleLoadError, loadPage, token])

  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(() => setToast(''), 4000)
    return () => window.clearTimeout(timer)
  }, [toast])

  const handleAuthenticated = useCallback((result) => {
    sessionStorage.setItem('sms_token', result.token)
    sessionStorage.setItem('sms_user', JSON.stringify(result.user))
    setData(null)
    setLoading(true)
    setToken(result.token)
    setUser(result.user)
    setAuthMode(null)
    setSocialSignup(null)
    setAuthError('')
    setAuthNotice('')
  }, [])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const oauthCode = params.get('oauth_code')
    const verificationToken = params.get('verify_token')
    const passwordToken = params.get('reset_token')
    const oauthError = params.get('auth_error')
    const hasAuthParameters = oauthCode || verificationToken || passwordToken || oauthError

    if (!hasAuthParameters) return

    window.history.replaceState(null, '', `${window.location.pathname}${window.location.hash}`)

    if (verificationToken) {
      api.post('/auth/verify-email', { token: verificationToken })
        .then(({ data: result }) => {
          setAuthError('')
          setAuthNotice(result.message)
          setUser((currentUser) => {
            if (!currentUser) return currentUser
            const nextUser = { ...currentUser, emailVerified: true }
            sessionStorage.setItem('sms_user', JSON.stringify(nextUser))
            return nextUser
          })
          fetchPage()
        })
        .catch((requestError) => setAuthError(getErrorMessage(requestError)))
    }

    if (oauthCode) {
      api.post('/auth/oauth/exchange', { code: oauthCode })
        .then(({ data: result }) => {
          if (result.requiresPhone) {
            setSocialSignup(result)
            setAuthMode('social-phone')
          } else {
            handleAuthenticated(result)
          }
        })
        .catch((requestError) => {
          const response = requestError.response?.data
          if (response?.email) setAuthEmail(response.email)
          setAuthError(response?.message || getErrorMessage(requestError))
        })
        .finally(() => setOauthProcessing(false))
    }
  }, [fetchPage, handleAuthenticated])

  const navigate = (page) => {
    if (page !== 'dashboard' && user?.emailVerified !== true) {
      setError('Verify your email address to access services.')
      return
    }

    setData(null)
    setError('')
    setLoading(true)
    setActivePage(page)
  }

  const logout = () => {
    sessionStorage.removeItem('sms_token')
    sessionStorage.removeItem('sms_user')
    setToken('')
    setUser(null)
    setData(null)
    setAuthMode(null)
  }

  if (window.location.pathname.replace(/\/+$/, '') === '/contact') {
    return <ContactUsPage />
  }

  if (!token) {
    return (
      <>
        <LandingPage
          onLogin={() => {
            setAuthMode('login')
            setAuthError('')
            setAuthNotice('')
          }}
          onRegister={() => {
            setAuthMode('register')
            setAuthError('')
            setAuthNotice('')
          }}
        />
        {authMode && (
          <AuthPage
            key={`${authMode}:${authEmail}:${authNotice}:${authError}:${socialSignup?.code || ''}`}
            initialMode={authMode}
            resetToken={resetToken}
            socialSignup={socialSignup}
            initialEmail={authEmail}
            initialNotice={authNotice}
            initialError={authError}
            onAuthenticated={handleAuthenticated}
            onBack={() => {
              setAuthMode(null)
              setSocialSignup(null)
            }}
          />
        )}
        {oauthProcessing && (
          <AuthProcessingOverlay label="Completing your sign in…" />
        )}
      </>
    )
  }

  const pageTitle = navigation.find((item) => item.id === activePage)?.label || 'Dashboard'
  const servicesUnlocked = user?.emailVerified === true

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" onClick={(event) => { event.preventDefault(); navigate('dashboard') }}>
          <img className="brand-logo" src="/dar-elmers-icon.png" alt="" /><span className="brand-name">Dar Elmer’s<small>Digital Services</small></span>
        </a>
        <div className="sidebar-profile">
          <span className="avatar profile-avatar">{(user?.name || user?.email || 'U').charAt(0).toUpperCase()}</span>
          <span className="profile-info"><strong>{user?.name || 'Your account'}</strong><small>{user?.email || ''}</small></span>
        </div>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          {navigation.map((item) => {
            const locked = item.id !== 'dashboard' && !servicesUnlocked
            return <button key={item.id} className={`nav-item ${activePage === item.id ? 'active' : ''}`} onClick={() => navigate(item.id)} disabled={locked} title={locked ? 'Verify your email to unlock services' : undefined}>
              <span className="nav-icon" aria-hidden="true">{item.icon}</span>{item.label}
              {item.id === 'wallet' && <span className="nav-arrow">›</span>}
            </button>
          })}
        </nav>
        <div className="sidebar-bottom">
          <a className="support-card" href="/contact" aria-label="Report a complaint">
            <span>Need a hand?</span>
            <p>We are always ready to provide assistant</p>
          </a>
          <button className="sidebar-logout" onClick={logout}>
            <span aria-hidden="true">↪</span> Sign out
          </button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="mobile-brand"><img className="brand-logo" src="/dar-elmers-icon.png" alt="" /><span className="brand-name">Dar Elmer’s<small>Digital Services</small></span></div>
          <div className="breadcrumbs"><span>Workspace</span><span className="crumb-separator">/</span><strong>{pageTitle}</strong></div>
          <div className="topbar-right"><span className="online-indicator" /> All systems ready</div>
          <button className="mobile-logout" onClick={logout}>Sign out</button>
        </header>
        <div className="page-content">
          {!servicesUnlocked && user?.email && <EmailVerificationBanner email={user.email} />}
          {error && <div className="inline-message error-message page-error">{error}<button onClick={() => { setError(''); setLoading(true); fetchPage() }}>Retry</button></div>}
          {toast && <div className="toast-message" role="status">{toast}</div>}
          {loading && !data ? <div className="loading-state"><span className="spinner" /> Loading your workspace…</div> : (
            <>
              {activePage === 'dashboard' && <DashboardPage data={data} onNavigate={navigate} servicesUnlocked={servicesUnlocked} />}
              {activePage === 'contacts' && <ContactsPage contacts={data?.contacts || []} onRefresh={fetchPage} notify={setToast} />}
              {activePage === 'campaigns' && <CampaignsPage data={data} onRefresh={fetchPage} notify={setToast} draftSaverRef={campaignDraftSaverRef} />}
              {activePage === 'test-sms' && <TestSmsPage notify={setToast} />}
              {activePage === 'wallet' && <WalletPage data={data} onRefresh={fetchPage} notify={setToast} />}
              {activePage === 'transactions' && <WalletPage data={data} onRefresh={fetchPage} notify={setToast} historyOnly />}
            </>
          )}
        </div>
      </main>
    </div>
  )
}

export default App
