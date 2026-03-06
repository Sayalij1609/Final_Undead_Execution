import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function AuthenticationView() {
    const { login, loading, error, clearError } = useAuth();
    const [teamId, setTeamId] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!teamId.trim() || !password.trim()) return;
        try {
            await login(teamId.trim(), password);
        } catch { }
    };

    return (
        <div className="auth-container">
            {/* Fullscreen video background */}
            <video
                className="auth-video-bg"
                autoPlay
                loop
                muted
                playsInline
            >
                <source src="/zombie-bg.mp4" type="video/mp4" />
            </video>

            {/* Dark overlay */}
            <div className="auth-bg-overlay" />

            {/* Scanlines */}
            <div className="auth-scanlines" />

            {/* Vignette */}
            <div className="auth-vignette" />

            {/* Content */}
            <div className="auth-content">
                {/* Horror Title */}
                <h1 className="auth-title glitch" data-text="">
                    UNDEAD<br />EXECUTION
                </h1>
                <p className="auth-subtitle">EXECUTE. OUTLAST. TERMINATE</p>
                <br />
                {/* Warning bar */}
                <div className="auth-warning-bar">
                    ⚠ INFECTION SPREADING... ⚠
                </div>

                {/* Login form */}
                <form className="auth-form" onSubmit={handleSubmit}>
                    {error && (
                        <div className="auth-error-terminal" onClick={clearError}>
                            ⚠ ERROR: {error}
                        </div>
                    )}

                    <div className="auth-field">
                        <label className="auth-label">► ENTER TEAM ID</label>
                        <input
                            id="team-id-input"
                            className="auth-input"
                            type="text"
                            value={teamId}
                            onChange={(e) => setTeamId(e.target.value)}
                            autoFocus
                            disabled={loading}
                            autoComplete="off"
                            spellCheck={false}
                        />
                    </div>

                    <div className="auth-field">
                        <label className="auth-label">► ENTER ACCESS PASSWORD</label>
                        <div style={{ position: 'relative' }}>
                            <input
                                id="password-input"
                                className="auth-input"
                                type={showPassword ? 'text' : 'password'}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                disabled={loading}
                                style={{ paddingRight: '44px' }}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((v) => !v)}
                                style={{
                                    position: 'absolute',
                                    right: '12px',
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    background: 'none',
                                    border: 'none',
                                    cursor: 'pointer',
                                    fontSize: '18px',
                                    opacity: 0.6,
                                    padding: '0',
                                    lineHeight: 1,
                                }}
                                tabIndex={-1}
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                            >
                                {showPassword ? '🙈' : '👁'}
                            </button>
                        </div>
                    </div>

                    <button
                        id="login-button"
                        className="auth-btn-unlock"
                        type="submit"
                        disabled={loading || !teamId.trim() || !password.trim()}
                    >
                        {loading ? '⏳ AUTHENTICATING...' : '⚠ UNLOCK STATION ⚠'}
                    </button>
                </form>
            </div>
        </div>
    );
}
