import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import BottomNav from '../../components/BottomNav/BottomNav';
import shopIcon from '../../assets/figma/shop_icon.png';
import { setStore } from '../../utils/auth';
import './ShopSelectPage.css';

const SHOPS = [
  { label: 'Tahir Khan', value: 'Tahir Khan' },
  { label: 'Amir Khan', value: 'Amir Khan' },
  { label: 'Bannu Beef', value: 'Bannu Beef' },
  { label: 'Naseeb Biryani', value: 'Naseeb Biryani' },
];

function ShopSelectPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { store } = location.state || { store: 'Outside GIK' };

  const handleShopClick = (shop) => {
    setStore(shop.value);
    navigate('/order/new', { state: { store, shop: shop.value } });
  };

  return (
    <div className="figma-screen shop-select-screen">
      <h1 className="figma-heading shop-select-screen__title">Choose Shop</h1>

      <div className="figma-card-grid shop-select-grid">
        {SHOPS.map((shop) => (
          <button
            key={shop.value}
            type="button"
            className="shop-tile-card"
            onClick={() => handleShopClick(shop)}
          >
            <img src={shopIcon} alt={shop.label} className="shop-tile-card__img" />
            <span className="shop-tile-card__label">{shop.label}</span>
          </button>
        ))}
      </div>

      <BottomNav />
    </div>
  );
}

export default ShopSelectPage;
