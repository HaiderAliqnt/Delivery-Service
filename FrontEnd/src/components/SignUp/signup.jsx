import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './signup.css';
import { FETCH_URL } from '../../layout.jsx';
import { setAuth } from '../../utils/auth.js';

function SignUP_page() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  const handleSignUp = async (e) => {
    e.preventDefault();
    try {
      if (!username || !phone || !password) {
        alert('All fields required');
        return;
      }
      const response = await fetch(`${FETCH_URL}/user/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: username,
          password,
          phone_number: phone,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        alert(data.message || 'Sign up failed');
        return;
      }

      if (data.success) {
        setAuth(data.token, data.role);
        navigate('/home');
      } else {
        alert(data.message || 'Invalid credentials');
      }
    } catch (error) {
      console.error('Signup Failed', error);
      alert('Server Error');
    }
  };

  return (
    <div id="Sign-up-container" className="figma-screen figma-screen--auth signup-screen">
      <h1 id="signup-text" className="signup-screen__title">
        SIGN UP
      </h1>

      <form className="signup-screen__form" onSubmit={handleSignUp}>
        <input
          type="text"
          placeholder="USER NAME"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="signup-screen__input"
          aria-label="User Name"
        />
        <input
          type="text"
          placeholder="PHONE NUM"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="signup-screen__input"
          aria-label="Phone Number"
        />
        <input
          type="password"
          placeholder="PASSWORD"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="signup-screen__input"
          aria-label="Password"
        />
        <button type="submit" id="sign-up-enter-button" className="signup-screen__enter-btn">
          ENTER
        </button>
      </form>

      <Link to="/login" className="signup-screen__back-link">
        Already have an account? SIGN IN
      </Link>
    </div>
  );
}

export default SignUP_page;
