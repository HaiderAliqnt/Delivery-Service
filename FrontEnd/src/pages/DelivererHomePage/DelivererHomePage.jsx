import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import BottomNav from '../../components/BottomNav/BottomNav';
import shopIcon from '../../assets/figma/shop_icon.png';
import { getRole, setRole } from '../../utils/auth.js';
import { setAvailability, getMyAvailability } from '../../api/deliverer.js';
import '../HomePage/HomePage.css';
import './DelivererHomePage.css';

const ZONES = [
  { label: 'Gen Store', value: 'GEN. STORE' },
  { label: 'Main Gate', value: 'MAIN GATE' },
  { label: 'Cafe', value: 'CAFE' },
  { label: 'Outside GIK', value: 'OUTSIDE GIK' },
  { label: 'Tahir Khan', value: 'TAHIR KHAN' },
];

function DelivererHomePage() {
  const navigate = useNavigate();
  const [activeIndex, setActiveIndex] = useState(0);
  const [online, setOnline] = useState(false);
  const [availError, setAvailError] = useState(null);

  setRole('deliverer');

  const activeZone = ZONES[activeIndex];

  useEffect(() => {
    getMyAvailability()
      .then((a) => {
        setOnline(a?.status === 'online');
        const idx = ZONES.findIndex((z) => z.value === a?.current_hostel);
        if (idx >= 0) setActiveIndex(idx);
      })
      .catch(() => {});
  }, []);

  const pushAvailability = async (status, zone) => {
    setAvailError(null);
    try {
      const a = await setAvailability({ status, current_hostel: zone.value });
      setOnline(a.availability.status === 'online');
    } catch {
      setAvailError('COULD NOT UPDATE AVAILABILITY');
    }
  };

  const toggleOnline = () => pushAvailability(online ? 'offline' : 'online', activeZone);

  const handlePrev = () => {
    const next = (activeIndex - 1 + ZONES.length) % ZONES.length;
    setActiveIndex(next);
    if (online) pushAvailability('online', ZONES[next]);
  };

  const handleNext = () => {
    const next = (activeIndex + 1) % ZONES.length;
    setActiveIndex(next);
    if (online) pushAvailability('online', ZONES[next]);
  };

  const handleZoneClick = () => {
    const userRole = getRole();
    if (userRole === 'deliverer') {
      navigate(`/browse/orders?location=${encodeURIComponent(activeZone.value)}`);
    }
  };

  return (
    <div className="figma-screen home-screen">
      <h1 className="figma-heading home-screen__heading">
        Where are we hanging out today ?
      </h1>

      <div className="home-carousel">
        <button
          key={activeZone.value}
          type="button"
          className="home-carousel__card"
          onClick={handleZoneClick}
        >
          <img
            src={shopIcon}
            alt={activeZone.label}
            className="home-carousel__img"
          />
          <span className="home-carousel__label">{activeZone.label}</span>
        </button>

        <div className="home-carousel__controls">
          <button
            type="button"
            className="home-carousel__arrow"
            onClick={handlePrev}
            aria-label="Previous location"
          >
            ←
          </button>

          <div className="home-carousel__dots" role="tablist" aria-label="Locations">
            {ZONES.map((zone, idx) => (
              <button
                key={zone.value}
                type="button"
                className={`home-carousel__dot ${idx === activeIndex ? 'home-carousel__dot--active' : ''}`}
                onClick={() => setActiveIndex(idx)}
                aria-label={`Select ${zone.label}`}
                aria-selected={idx === activeIndex}
              />
            ))}
          </div>

          <button
            type="button"
            className="home-carousel__arrow"
            onClick={handleNext}
            aria-label="Next location"
          >
            →
          </button>
        </div>
      </div>

      {availError && <p className="feed-screen__empty">{availError}</p>}

      <div className="home-screen__quick-actions">
        <button
          type="button"
          className="home-screen__pill-btn"
          onClick={() => navigate('/myOpenDeliveries')}
        >
          My Deliveries
        </button>
        <button
          type="button"
          className="home-screen__pill-btn"
          onClick={toggleOnline}
        >
          {online ? 'Online' : 'Offline'}
        </button>
        <button
          type="button"
          className="home-screen__pill-btn"
          onClick={() => navigate('/home')}
        >
          Order Mode
        </button>
      </div>

      <BottomNav />
    </div>
  );
}

export default DelivererHomePage;
