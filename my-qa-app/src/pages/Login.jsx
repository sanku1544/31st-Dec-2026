import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { staticUsers } from '../data/users';
import AmbientBackground from '../components/AmbientBackground';

export default function Login({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    const user = staticUsers.find(
      (u) => u.username === username.trim() && u.password === password
    );
    if (user) {
      setError('');
      onLogin(user);
      navigate(user.role === 'admin' ? '/admin' : '/user');
    } else {
      setError('Oops! That secret key didn’t match 🙈');
      setShakeKey((k) => k + 1);
    }
  };

  return (
    <>
      <AmbientBackground mood="default" />

      <main className="login-shell">
        <motion.div
          key={shakeKey}
          initial={
            shakeKey === 0
              ? { scale: 0.92, opacity: 0, y: 24 }
              : { x: [0, -10, 10, -8, 8, -4, 4, 0] }
          }
          animate={
            shakeKey === 0
              ? { scale: 1, opacity: 1, y: 0 }
              : { x: 0, scale: 1, opacity: 1, y: 0 }
          }
          transition={{ duration: shakeKey === 0 ? 0.65 : 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="glass-card-strong login-card"
        >
          <motion.div
            className="envelope-badge"
            animate={{ y: [0, -6, 0], rotate: [-3, 3, -3] }}
            transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
            aria-hidden="true"
          >
            💌
          </motion.div>

          <h1 className="login-title">Secret Access</h1>
          <p className="login-subtitle">
            A little something made just for you…
          </p>

          <form onSubmit={handleSubmit} noValidate>
            <div className="field-group">
              <label className="field-label" htmlFor="login-username">
                Username
              </label>
              <input
                id="login-username"
                className="romantic-input"
                type="text"
                placeholder="Enter your secret name"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (error) setError('');
                }}
                autoComplete="username"
                required
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="login-password">
                Secret Password
              </label>
              <div className="password-wrap">
                <input
                  id="login-password"
                  className="romantic-input"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter the secret code"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                  autoComplete="current-password"
                  style={{ paddingRight: '46px' }}
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? '🙈' : '👁️'}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-yes btn-lg btn-shimmer"
              style={{ width: '100%', marginTop: '8px' }}
            >
              Open Letter 💖
            </button>
          </form>

          {error && (
            <motion.p
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-error"
              role="alert"
            >
              {error}
            </motion.p>
          )}

          <p className="login-footer-note">Made with all my heart ✨</p>
        </motion.div>
      </main>
    </>
  );
}
