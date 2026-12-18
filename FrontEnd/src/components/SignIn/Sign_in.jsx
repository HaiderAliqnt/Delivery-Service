import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { setAuth } from '../../utils/auth';
import './sign_in.css';
import { FETCH_URL } from '../../layout.jsx';

function SignIN_page() {
  const navigate = useNavigate();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  const SignIN_func = async (e) => {
    e.preventDefault();

    try {
      const response = await fetch(`${FETCH_URL}/user/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phone_number: phone,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Request failed');
      }

      if (data.success) {
        setAuth(data.token, data.role);
        navigate('/home');
      } else {
        alert(data.message || 'Invalid credentials');
      }
    } catch (error) {
      console.error('Login Failed', error);
      alert(error.message || 'Server Error');
    }
  };

  return (
    <div id="Signin-box-container" className="figma-screen figma-screen--auth signin-screen">
      <div className="signin-screen__top">
        <h1 className="signin-screen__title">SIGN IN</h1>

        <form className="signin-screen__form" onSubmit={SignIN_func}>
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="signin-screen__input"
            placeholder="PHONE NUM"
            aria-label="Phone Number"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="signin-screen__input"
            placeholder="PASSWORD"
            aria-label="Password"
          />
          <button type="submit" id="signin-enter-button" className="signin-screen__enter-btn">
            ENTER
          </button>
        </form>
      </div>

      <div id="create-account-section" className="signin-screen__sheet">
        <h4 id="first-time" className="signin-screen__first-time">
          FIRST TIME?
        </h4>
        <Link to="/signup" className="signin-screen__signup-link">
          <button type="button" id="create-account-button" className="signin-screen__signup-btn">
            SIGNUP
          </button>
        </Link>
      </div>
    </div>
  );
}

export default SignIN_page;
