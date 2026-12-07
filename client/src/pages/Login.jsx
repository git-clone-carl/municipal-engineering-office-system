import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Icon } from '../components/UI';

const SLIDESHOW_IMAGES = Array.from({ length: 12 }, (_, i) => `/slideshow/${i + 1}.jpg`);

export default function Login() {
  const { login } = useAuth();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [bgIndex, setBgIndex] = useState(0);

  useEffect(() => {
    const saved = localStorage.getItem('remember_user');
    if (saved) {
      setUsername(saved);
      setRemember(true);
    }
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setBgIndex((i) => (i + 1) % SLIDESHOW_IMAGES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    try {
      await login(username.trim(), password);
      if (remember) localStorage.setItem('remember_user', username.trim());
      else localStorage.removeItem('remember_user');
    } catch (err) {
      setLoginError(err.message || 'Invalid username or password');
    } finally {
      setLoginLoading(false);
    }
  };

  return (
    <div className="fb-login-page">
      <div className="login-bg">
        {SLIDESHOW_IMAGES.map((src, i) => (
          <img
            key={src}
            src={src}
            alt=""
            className={`login-bg-img ${i === bgIndex ? 'active' : ''}`}
          />
        ))}
        <div className="login-bg-overlay" />
      </div>

      <div className="fb-login-centered">
        {/* Centered Stacked Seal + Wordmark */}
        <div className="fb-centered-brand">
          <img src="/gumaca-seal.png" alt="Municipality of Gumaca Seal" className="fb-meo-seal-centered" />
          <img src="/gumaca-wordmark.png" alt="Republic of the Philippines, Municipality of Gumaca, Province of Quezon" className="fb-meo-wordmark-centered" />
        </div>

        {/* Unified Login Card */}
        <div className="fb-login-card-wrap">
          <div className="fb-login-card">
            <div className="login-card-head">
              <h2 className="login-card-title">Sign in to your account</h2>
              <p className="login-card-sub">Enter your office credentials to continue</p>
            </div>

            <form onSubmit={handleLoginSubmit}>
              {loginError && <div className="login-error">{loginError}</div>}
              <div className="form-group">
                <label>Username</label>
                <div className="login-input-wrap">
                  <span className="login-input-icon">
                    <Icon name="users" size={17} />
                  </span>
                  <input
                    className="form-control fb-input login-input-has-icon"
                    placeholder="Enter your username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    autoFocus
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Password</label>
                <div className="password-field login-input-wrap">
                  <span className="login-input-icon">
                    <Icon name="key" size={17} />
                  </span>
                  <input
                    className="form-control fb-input login-input-has-icon"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    title={showPassword ? 'Hide password' : 'Show password'}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <Icon name="view" size={18} />
                    ) : (
                      <Icon name="shield" size={18} />
                    )}
                  </button>
                </div>
              </div>

              <div className="form-group" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
                <label htmlFor="remember" className="ui-checkbox-label" style={{ margin: 0 }}>
                  <input
                    type="checkbox"
                    id="remember"
                    className="ui-checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                  />
                  <span>Remember me</span>
                </label>
              </div>

              <button
                type="submit"
                className="btn btn-primary fb-login-btn"
                disabled={loginLoading}
              >
                <Icon name="send" size={16} />
                <span>{loginLoading ? 'Signing in...' : 'Sign In'}</span>
              </button>
            </form>
          </div>
        </div>

        <div className="login-slide-dots" aria-label="Background slideshow">
          {SLIDESHOW_IMAGES.map((src, i) => (
            <button
              key={src}
              type="button"
              className={`login-slide-dot ${i === bgIndex ? 'active' : ''}`}
              onClick={() => setBgIndex(i)}
              aria-label={`Slide ${i + 1}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
