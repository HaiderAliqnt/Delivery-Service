import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import navHome from '../../assets/figma/nav_home.png';
import navProfile from '../../assets/figma/nav_profile.png';
import navSettings from '../../assets/figma/nav_settings.png';
import navCircle from '../../assets/figma/nav_circle.svg';
import { getRole } from '../../utils/auth.js';
import './BottomNav.css';

function BottomNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const role = getRole();
  const isDelivererPath =
    location.pathname.includes('deliverer') ||
    location.pathname.includes('browse') ||
    location.pathname.includes('order-confirmation') ||
    location.pathname.includes('orderConfirmed') ||
    role === 'deliverer';

  const handleHome = () => {
    navigate(isDelivererPath ? '/home/deliverer' : '/home');
  };

  const handleSwitchMode = () => {
    if (isDelivererPath) {
      navigate('/home');
    } else {
      navigate('/home/deliverer');
    }
  };

  return (
    <nav className="figma-bottom-nav" aria-label="Bottom Navigation">
      <div className="figma-bottom-nav__pill">
        <button
          type="button"
          className="figma-bottom-nav__icon-btn"
          onClick={() => navigate('/profile')}
          aria-label="Profile"
          title="Profile"
        >
          <img src={navProfile} alt="Profile" className="figma-bottom-nav__icon" />
        </button>

        <button
          type="button"
          className="figma-bottom-nav__center-btn"
          onClick={handleHome}
          aria-label="Home"
          title="Home"
        >
          <img src={navCircle} alt="" className="figma-bottom-nav__circle-bg" aria-hidden="true" />
          <img src={navHome} alt="Home" className="figma-bottom-nav__home-icon" />
        </button>

        <button
          type="button"
          className="figma-bottom-nav__icon-btn"
          onClick={handleSwitchMode}
          aria-label={isDelivererPath ? 'Switch to Customer Mode' : 'Switch to Deliverer Mode'}
          title={isDelivererPath ? 'Switch to Customer Mode' : 'Switch to Deliverer Mode'}
        >
          <img src={navSettings} alt="Switch Mode" className="figma-bottom-nav__icon" />
        </button>
      </div>
    </nav>
  );
}

export default BottomNav;
