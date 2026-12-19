import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import navHome from '../../assets/figma/nav_home.png';
import navProfile from '../../assets/figma/nav_profile.png';
import navSettings from '../../assets/figma/nav_settings.png';
import navCircle from '../../assets/figma/nav_circle.svg';
import { getRole, setRole } from '../../utils/auth.js';
import './BottomNav.css';

function BottomNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const role = getRole();

  const isDelivererMode =
    location.pathname.includes('deliverer') ||
    location.pathname.includes('browse') ||
    location.pathname.includes('order-confirmation') ||
    location.pathname.includes('orderConfirmed') ||
    location.pathname.includes('myOpenDeliveries') ||
    role === 'deliverer';

  const activeTab = location.pathname.startsWith('/profile')
    ? 'profile'
    : location.pathname.includes('myOpenOrders') ||
      location.pathname.includes('myOpenDeliveries')
      ? 'activity'
      : 'home';

  const handleHome = () => {
    navigate(isDelivererMode ? '/home/deliverer' : '/home');
  };

  const handleSwitchRole = (targetRole) => {
    setRole(targetRole);
    navigate(targetRole === 'deliverer' ? '/home/deliverer' : '/home');
  };

  const handleActivity = () => {
    navigate(isDelivererMode ? '/myOpenDeliveries' : '/myOpenOrders');
  };

  return (
    <>
      <div className="role-switcher" role="group" aria-label="Switch mode">
        <button
          type="button"
          className={`role-switcher__btn ${!isDelivererMode ? 'role-switcher__btn--active' : ''}`}
          onClick={() => handleSwitchRole('customer')}
          aria-pressed={!isDelivererMode}
        >
          Customer
        </button>
        <button
          type="button"
          className={`role-switcher__btn ${isDelivererMode ? 'role-switcher__btn--active' : ''}`}
          onClick={() => handleSwitchRole('deliverer')}
          aria-pressed={isDelivererMode}
        >
          Deliverer
        </button>
      </div>

      <nav className="figma-bottom-nav" aria-label="Bottom Navigation">
        <div className="figma-bottom-nav__pill">
          <button
            type="button"
            className={`figma-bottom-nav__tab ${activeTab === 'profile' ? 'figma-bottom-nav__tab--active' : ''}`}
            onClick={() => navigate('/profile')}
            aria-label="Profile"
            aria-current={activeTab === 'profile' ? 'page' : undefined}
            title="Profile"
          >
            {activeTab === 'profile' && (
              <img src={navCircle} alt="" className="figma-bottom-nav__circle-bg" aria-hidden="true" />
            )}
            <img src={navProfile} alt="Profile" className="figma-bottom-nav__icon" />
          </button>

          <button
            type="button"
            className={`figma-bottom-nav__tab ${activeTab === 'home' ? 'figma-bottom-nav__tab--active' : ''}`}
            onClick={handleHome}
            aria-label="Home"
            aria-current={activeTab === 'home' ? 'page' : undefined}
            title="Home"
          >
            {activeTab === 'home' && (
              <img src={navCircle} alt="" className="figma-bottom-nav__circle-bg" aria-hidden="true" />
            )}
            <img src={navHome} alt="Home" className="figma-bottom-nav__icon figma-bottom-nav__icon--home" />
          </button>

          <button
            type="button"
            className={`figma-bottom-nav__tab ${activeTab === 'activity' ? 'figma-bottom-nav__tab--active' : ''}`}
            onClick={handleActivity}
            aria-label={isDelivererMode ? 'My Deliveries' : 'My Orders'}
            aria-current={activeTab === 'activity' ? 'page' : undefined}
            title={isDelivererMode ? 'My Deliveries' : 'My Orders'}
          >
            {activeTab === 'activity' && (
              <img src={navCircle} alt="" className="figma-bottom-nav__circle-bg" aria-hidden="true" />
            )}
            <img src={navSettings} alt={isDelivererMode ? 'My Deliveries' : 'My Orders'} className="figma-bottom-nav__icon" />
          </button>
        </div>
      </nav>
    </>
  );
}

export default BottomNav;
