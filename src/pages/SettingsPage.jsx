import { useState } from 'react';
import { useApp } from '../lib/AppContext.jsx';
import FeedbackModal from '../components/FeedbackModal.jsx';
import { backend } from '../lib/backend/index.js';
import { sfx } from '../game/audio.js';

export default function SettingsPage() {
  const { settings, setSetting, user, setAuthOpen, isDemo, showToast, act, owns } = useApp();
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const hasJackFrost = owns('skin', 'elf_jackfrost');
  const Toggle = ({ k, label, hint }) => (
    <label className="toggle"><input type="checkbox" checked={!!settings[k]} onChange={(e) => setSetting({ [k]: e.target.checked })} /><span><b>{label}</b>{hint && <small>{hint}</small>}</span></label>
  );
  return (
    <div className="page narrow">
      <h1>Settings</h1>
      <div className="panel">
        <h2>Sound</h2>
        {Toggle({ k: 'sfx', label: 'Sound effects' })}
        {Toggle({ k: 'music', label: 'Music', hint: 'A quiet jingle while you play.' })}
        <label className="slider">Volume {Math.round(settings.volume * 100)}%
          <input type="range" min="0" max="1" step="0.05" value={settings.volume} onChange={(e) => setSetting({ volume: Number(e.target.value) })} onPointerUp={() => sfx('level')} />
        </label>
      </div>
      <div className="panel">
        <h2>Display and controls</h2>
        {Toggle({ k: 'snow', label: 'Snowfall', hint: 'On the website and in the arena. Turn off for a calmer screen.' })}
        {Toggle({ k: 'shake', label: 'Screen shake' })}
        {Toggle({ k: 'mouseAim', label: 'Aim attacks with the mouse', hint: 'Snowballs, candy canes and bombs fire toward your cursor instead of the nearest enemy, and dashes follow it. Desktop only: touch screens always auto-aim.' })}
        <label className="slider">Touch controls
          <select value={settings.touch} onChange={(e) => setSetting({ touch: e.target.value })}>
            <option value="auto">Automatic (show on touch screens)</option><option value="on">Always show</option><option value="off">Never show</option>
          </select>
        </label>
      </div>
      {hasJackFrost && <div className="panel">
        <h2>Jack Frost challenge</h2>
        <p>Keep your level-up upgrades between Jack Frost runs. They carry into each next run while this is on; enemies have more health, move faster, and hit harder.</p>
        {Toggle({ k: 'frostboundUpgrades', label: 'Carry upgrades between runs', hint: 'Only applies while playing as Jack Frost. Turn it off to start fresh.' })}
      </div>}
      <div className="panel">
        <h2>Feedback</h2>
        <p>Found a bug, or have an idea for the game? I read everything.</p>
        <button className="btn" onClick={() => (!user && !isDemo ? setAuthOpen(true) : setFeedbackOpen(true))}>Send feedback or a suggestion</button>
        {!user && !isDemo && <p className="muted small-text">Sign in first. This keeps spam out.</p>}
      </div>
      {feedbackOpen && <FeedbackModal onClose={() => setFeedbackOpen(false)} />}
      <div className="panel">
        <h2>Account</h2>
        {user ? (
          <><p>Signed in as <b>{user.username}</b>. Settings sync to your account.</p><button className="btn ghost" onClick={() => backend.signOut()}>Sign out</button></>
        ) : <><p>You are playing as a guest.</p><button className="btn" onClick={() => setAuthOpen(true)}>Sign in or create an account</button></>}
        {isDemo && (
          <div className="danger">
            <p className="muted">Demo mode keeps everything in this browser.</p>
            {user && <button className="btn ghost" onClick={() => act(() => backend.grantOwner(), 'Owner title and secret skins granted (demo only)')}>Grant myself the Owner title and secret skins</button>}
            <button className="btn ghost" onClick={async () => { if (window.confirm('Delete all demo players and progress on this device?')) { await backend.resetAll(); showToast('Demo data cleared'); } }}>Reset demo data</button>
          </div>
        )}
      </div>
    </div>
  );
}
