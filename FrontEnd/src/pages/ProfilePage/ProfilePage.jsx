import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import BottomNav from '../../components/BottomNav/BottomNav';
import LoadingPixel from '../../components/LoadingPixel/LoadingPixel';
import avatarImg from '../../assets/figma/avatar.png';
import { getProfile } from '../../api/profile';
import { logout } from '../../utils/auth';
import { closeSocket } from '../../api/socket.js';
import './ProfilePage.css';
import '../ErrorPanel/ErrorPanel.css';

function ProfilePage() {
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    getProfile()
      .then((data) => {
        if (mounted) {
          setProfile(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (mounted) {
          setError('FAILED TO LOAD PROFILE.');
          setLoading(false);
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleLogout = () => {
    closeSocket();
    logout();
    navigate('/');
  };

  return (
    <div className="figma-screen profile-screen">
      <div className="profile-shell">
        <div className="profile-topbar">
          <h1 className="figma-heading profile-screen__title">Profile</h1>
        </div>

        {loading && <LoadingPixel />}
        {error && <div className="error-panel">{error}</div>}

        {!loading && profile && (
          <div className="profile-dashboard">
            {/* Left Column: Identity & Quick Actions */}
            <aside className="profile-sidebar">
              <div className="profile-identity-wrap">
                <div className="profile-avatar-ring">
                  <img
                    src={profile.avatar || avatarImg}
                    alt={profile.name || 'Profile avatar'}
                    className="profile-avatar-img"
                  />
                </div>

                <div className="profile-identity-card">
                  <h2 className="profile-identity-name">{profile.name}</h2>
                  <span className="profile-role-badge">
                    {(profile.role || 'customer').toUpperCase()}
                  </span>

                  <div className="profile-quick-links">
                    <button
                      type="button"
                      className="profile-quick-btn"
                      onClick={() => navigate('/myOpenOrders')}
                    >
                      My Orders
                    </button>
                    <button
                      type="button"
                      className="profile-quick-btn"
                      onClick={() => navigate('/myOpenDeliveries')}
                    >
                      My Deliveries
                    </button>
                  </div>

                  <button
                    type="button"
                    className="profile-logout-btn"
                    onClick={handleLogout}
                  >
                    LOGOUT
                  </button>
                </div>
              </div>
            </aside>

            {/* Right Column: Stats Grid & Recent Activity */}
            <main className="profile-main">
              <section className="profile-section">
                <h3 className="profile-section-label">STATS</h3>
                <div className="profile-stats-grid">
                  <div className="profile-stat-card">
                    <span className="profile-stat-label">RATING</span>
                    <span className="profile-stat-value">
                      ★ {profile.rating ?? '—'}
                    </span>
                  </div>
                  <div className="profile-stat-card">
                    <span className="profile-stat-label">TRUST SCORE</span>
                    <span className="profile-stat-value">
                      {profile.trustScore ?? 100}
                    </span>
                  </div>
                  <div className="profile-stat-card">
                    <span className="profile-stat-label">ORDERS PLACED</span>
                    <span className="profile-stat-value">
                      {profile.stats?.ordersPlaced ?? 0}
                    </span>
                  </div>
                  <div className="profile-stat-card">
                    <span className="profile-stat-label">DELIVERED</span>
                    <span className="profile-stat-value">
                      {profile.stats?.ordersDelivered ?? 0}
                    </span>
                  </div>
                </div>

                {profile.role === 'deliverer' && (
                  <div className="profile-earnings-card">
                    <span className="profile-stat-label">TOTAL EARNINGS</span>
                    <span className="profile-earnings-value">
                      PKR {profile.stats?.earnings ?? 0}
                    </span>
                  </div>
                )}
              </section>

              <section className="profile-section">
                <h3 className="profile-section-label">RECENT ACTIVITY</h3>
                <div className="profile-activity-card">
                  {profile.recentActivity && profile.recentActivity.length > 0 ? (
                    <div className="profile-activity-list">
                      {profile.recentActivity.map((activity) => (
                        <div key={activity.id} className="profile-activity-item">
                          <span className="profile-activity-dot" aria-hidden="true" />
                          <span>{activity.label}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="profile-activity-empty">No recent activity yet</p>
                  )}
                </div>
              </section>
            </main>
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
}

export default ProfilePage;
