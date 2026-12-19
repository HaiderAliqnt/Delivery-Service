import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import BottomNav from '../../components/BottomNav/BottomNav';
import shopIcon from '../../assets/figma/shop_icon.png';
import { setRole, setStore } from '../../utils/auth.js';
import './HomePage.css';

const STORES = [
  { label: 'Gen Store', value: 'GEN. STORE' },
  { label: 'Main Gate', value: 'MAIN GATE' },
  { label: 'Cafe', value: 'CAFE' },
  { label: 'Outside GIK', value: 'OUTSIDE GIK' },
  { label: 'Tahir Khan', value: 'TAHIR KHAN' },
];

function HomePage() {
  const navigate = useNavigate();
  const [activeIndex, setActiveIndex] = useState(0);

  setRole('customer');

  const activeStore = STORES[activeIndex];

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + STORES.length) % STORES.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % STORES.length);
  };

  const handleStoreSelect = () => {
    setStore(activeStore.value);
    if (activeStore.value === 'OUTSIDE GIK') {
      navigate('/order/new/shop');
    } else {
      navigate('/order/new');
    }
  };

  return (
    <div className="figma-screen home-screen">
      <h1 className="figma-heading home-screen__heading">
        Where are we ordering from today ?
      </h1>

      <div className="home-carousel">
        <button
          key={activeStore.value}
          type="button"
          className="home-carousel__card"
          onClick={handleStoreSelect}
        >
          <img
            src={shopIcon}
            alt={activeStore.label}
            className="home-carousel__img"
          />
          <span className="home-carousel__label">{activeStore.label}</span>
        </button>

        <div className="home-carousel__controls">
          <button
            type="button"
            className="home-carousel__arrow"
            onClick={handlePrev}
            aria-label="Previous store"
          >
            ←
          </button>

          <div className="home-carousel__dots" role="tablist" aria-label="Stores">
            {STORES.map((store, idx) => (
              <button
                key={store.value}
                type="button"
                className={`home-carousel__dot ${idx === activeIndex ? 'home-carousel__dot--active' : ''}`}
                onClick={() => setActiveIndex(idx)}
                aria-label={`Select ${store.label}`}
                aria-selected={idx === activeIndex}
              />
            ))}
          </div>

          <button
            type="button"
            className="home-carousel__arrow"
            onClick={handleNext}
            aria-label="Next store"
          >
            →
          </button>
        </div>
      </div>

      <div className="home-screen__quick-actions">
        <button
          type="button"
          className="home-screen__pill-btn"
          onClick={() => navigate('/myOpenOrders')}
        >
          My Orders
        </button>
        <button
          type="button"
          className="home-screen__pill-btn"
          onClick={() => navigate('/home/deliverer')}
        >
          Deliver Mode
        </button>
      </div>

      <BottomNav />
    </div>
  );
}

export default HomePage;
