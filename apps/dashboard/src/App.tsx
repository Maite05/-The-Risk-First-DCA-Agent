/**
 * APP ROOT
 * Router, nav shell, and global styles.
 * Dark terminal aesthetic — this is a trading agent, not a SaaS dashboard.
 */

import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import Dashboard  from './pages/Dashboard.js';
import Trades     from './pages/Trades.js';
import Portfolio  from './pages/Portfolio.js';

const NAV_LINKS = [
  { to: '/',          label: 'Overview' },
  { to: '/trades',    label: 'Trades'   },
  { to: '/portfolio', label: 'Portfolio'},
];

export default function App() {
  return (
    <BrowserRouter>
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #020617 0%, #0a0f1e 50%, #020617 100%)',
        color: '#e2e8f0',
        fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
      }}>

        {/* ── Top nav ───────────────────────────────────────────────────── */}
        <nav style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '0 24px', height: 52,
          background: 'rgba(2,6,23,0.8)',
          borderBottom: '1px solid rgba(255,255,255,0.05)',
          backdropFilter: 'blur(12px)',
          position: 'sticky', top: 0, zIndex: 50,
        }}>
          {/* Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{
              fontSize: 15, fontWeight: 800,
              background: 'linear-gradient(90deg, #3b82f6, #8b5cf6)',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
              letterSpacing: '-0.02em',
            }}>
              DCA·AGENT
            </span>
            <span style={{
              fontSize: 9, fontWeight: 700, letterSpacing: '0.1em',
              color: '#334155', textTransform: 'uppercase', marginTop: 1,
            }}>
              BSC / TRACK 1
            </span>
          </div>

          {/* Links */}
          <div style={{ display: 'flex', gap: 4 }}>
            {NAV_LINKS.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                style={({ isActive }) => ({
                  fontSize: 12, fontWeight: 600, padding: '5px 14px', borderRadius: 8,
                  textDecoration: 'none', letterSpacing: '0.02em',
                  color: isActive ? '#f1f5f9' : '#475569',
                  background: isActive ? 'rgba(255,255,255,0.07)' : 'transparent',
                  transition: 'all 0.15s',
                })}
              >
                {label}
              </NavLink>
            ))}
          </div>

          {/* Live indicator */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{
              width: 7, height: 7, borderRadius: '50%',
              background: '#22c55e',
              boxShadow: '0 0 6px #22c55e',
              animation: 'pulse 2s infinite',
            }} />
            <span style={{ fontSize: 10, color: '#334155', fontFamily: 'monospace' }}>LIVE</span>
          </div>
        </nav>

        {/* ── Routes ───────────────────────────────────────────────────── */}
        <Routes>
          <Route path="/"          element={<Dashboard  />} />
          <Route path="/trades"    element={<Trades     />} />
          <Route path="/portfolio" element={<Portfolio  />} />
        </Routes>

        {/* ── Global CSS ───────────────────────────────────────────────── */}
        <style>{`
          * { box-sizing: border-box; }
          body { margin: 0; }
          @keyframes pulse {
            0%, 100% { opacity: 1; }
            50%       { opacity: 0.4; }
          }
          ::-webkit-scrollbar { width: 6px; height: 6px; }
          ::-webkit-scrollbar-track { background: transparent; }
          ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.08); border-radius: 99px; }
          a { text-decoration: none; }
          a:hover { opacity: 0.8; }
          button:disabled { opacity: 0.35; cursor: not-allowed; }
        `}</style>
      </div>
    </BrowserRouter>
  );
}
