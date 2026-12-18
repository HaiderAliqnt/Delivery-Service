import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import BottomNav from '../../components/BottomNav/BottomNav';
import LoadingPixel from '../../components/LoadingPixel/LoadingPixel';
import avatarImg from '../../assets/figma/avatar.png';
import iconCall from '../../assets/figma/icon_call.png';
import iconText from '../../assets/figma/icon_text.png';
import { getOrderID } from '../../utils/auth';
import { getStatus } from '../../api/orders';
import { getDelivererInfo } from '../../api/deliverer';
import { onRealtime } from '../../api/socket.js';
import '../OrderConfirmation/OrderConfirmation.css';
import './PickedCustomerPage.css';

export default function PickedCustomerPage() {
  const navigate = useNavigate();
  const orderId = getOrderID();

  const [order, setOrder] = useState(null);
  const [deliverer, setDeliverer] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!orderId) {
      setLoading(false);
      return;
    }

    const fetchOrder = async () => {
      try {
        const [statusRes, delivRes] = await Promise.all([
          getStatus(orderId),
          getDelivererInfo(orderId).catch(() => null),
        ]);
        const orderData = statusRes?.order_status ?? statusRes;
        const delivData = delivRes?.deliverer_info ?? delivRes;

        setOrder(orderData);
        setDeliverer(delivData);
        setLoading(false);

        if (orderData?.status === 'delivered') {
          navigate('/order/customer/delivered');
        }
      } catch (err) {
        console.error('Error fetching order', err);
        setLoading(false);
      }
    };

    fetchOrder();
    const interval = setInterval(fetchOrder, 3000);
    const off = onRealtime(['order:statusUpdated'], fetchOrder);
    return () => {
      clearInterval(interval);
      off();
    };
  }, [orderId, navigate]);

  const phone = deliverer?.deliverer_phone || '';
  const name = deliverer?.deliverer_name || order?.deliverer_name || 'Assigned Fellow';
  const rating = deliverer?.deliverer_rating || 'Basic Deliverer';

  const handleCall = () => {
    if (phone) {
      window.location.href = `tel:${phone}`;
    } else {
      alert('Deliverer phone number not available yet.');
    }
  };

  const handleText = () => {
    if (phone) {
      window.location.href = `sms:${phone}`;
    } else {
      alert('Deliverer phone number not available yet.');
    }
  };

  return (
    <div className="figma-screen waiting-screen">
      <h1 className="figma-heading waiting-screen__title">
        Sit tight waiting for pickup
      </h1>

      {loading ? (
        <LoadingPixel />
      ) : (
        <>
          <div className="chose-card-wrap waiting-screen__card-wrap">
            <div className="chose-card__avatar-badge">
              <img src={avatarImg} alt="Deliverer avatar" className="chose-card__avatar-img" />
            </div>

            <div className="chose-card waiting-screen__card">
              <div className="waiting-screen__info-list">
                <div className="waiting-screen__info-row">
                  <span className="waiting-screen__label">Name</span>
                  <span className="waiting-screen__val">{name}</span>
                </div>
                <div className="waiting-screen__info-row">
                  <span className="waiting-screen__label">ETA</span>
                  <span className="waiting-screen__val">~10 mins</span>
                </div>
                <div className="waiting-screen__info-row">
                  <span className="waiting-screen__label">Rating</span>
                  <span className="waiting-screen__val">{rating}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="waiting-screen__actions">
            <button
              type="button"
              className="waiting-pill-btn"
              onClick={handleCall}
            >
              <span className="waiting-pill-btn__circle">
                <img src={iconCall} alt="" className="waiting-pill-btn__icon" />
              </span>
              <span className="waiting-pill-btn__text">Call them</span>
            </button>

            <button
              type="button"
              className="waiting-pill-btn"
              onClick={handleText}
            >
              <span className="waiting-pill-btn__circle">
                <img src={iconText} alt="" className="waiting-pill-btn__icon" />
              </span>
              <span className="waiting-pill-btn__text">Text them</span>
            </button>
          </div>
        </>
      )}

      <BottomNav />
    </div>
  );
}
