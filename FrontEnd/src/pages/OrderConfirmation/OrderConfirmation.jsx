import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getStatus } from '../../api/orders';
import { claimOrder } from '../../api/deliverer';
import { getDelivererIdFromToken, getOrderID } from '../../utils/auth';
import BottomNav from '../../components/BottomNav/BottomNav';
import LoadingPixel from '../../components/LoadingPixel/LoadingPixel';
import avatarImg from '../../assets/figma/avatar.png';
import iconReject from '../../assets/figma/icon_reject.png';
import iconAccept from '../../assets/figma/icon_accept.png';
import './OrderConfirmation.css';

function parseItemLines(instructions) {
  if (!instructions) return [];
  return instructions
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const m = line.match(/^(.+?)\s+x(\d+)$/i) || line.match(/^(\d+)\s+(.+)$/);
      if (m) {
        if (/^\d+$/.test(m[1])) return { name: m[2], qty: `x${m[1]}` };
        return { name: m[1], qty: `x${m[2]}` };
      }
      return { name: line, qty: '' };
    });
}

function OrderConfirmationPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const orderId = id || getOrderID();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!orderId) {
      setLoading(false);
      return;
    }

    const fetchOrder = async () => {
      try {
        const data = await getStatus(orderId);
        const orderData = data?.order_status ?? data;
        setOrder(orderData);
        setLoading(false);
      } catch (err) {
        setError('FAILED TO LOAD ORDER');
        setLoading(false);
      }
    };
    fetchOrder();
  }, [orderId]);

  const handleClaim = async () => {
    try {
      const deliverer_id = getDelivererIdFromToken();
      if (!deliverer_id) {
        setError('Please sign in as deliverer');
        return;
      }
      await claimOrder(orderId);
      navigate('/orderConfirmed');
    } catch (err) {
      // 409 => someone else claimed it first
      setError((err.message || 'FAILED TO CLAIM ORDER').toUpperCase());
    }
  };

  const handleReject = () => {
    navigate(-1);
  };

  const items = parseItemLines(order?.special_instructions);

  return (
    <div className="figma-screen chose-screen">
      <h1 className="figma-heading chose-screen__title">You chose</h1>

      {loading && <LoadingPixel />}
      {error && <div className="error-panel">{error}</div>}

      {!loading && !error && order && (
        <>
          <div className="chose-card-wrap">
            <div className="chose-card__avatar-badge">
              <img src={avatarImg} alt="Customer avatar" className="chose-card__avatar-img" />
            </div>

            <div className="chose-card">
              <h2 className="chose-card__hostel">
                {order.delivery_hostel || 'H-10'}
              </h2>

              <div className="chose-card__items">
                {items.length > 0 ? (
                  items.map((item, idx) => (
                    <div key={idx} className="chose-card__item-row">
                      <span>{item.name}</span>
                      {item.qty && <span>{item.qty}</span>}
                    </div>
                  ))
                ) : (
                  <div className="chose-card__item-row">
                    <span>{order.special_instructions || 'Order items'}</span>
                  </div>
                )}
              </div>

              <div className="chose-card__price">
                {order.total_price ? `${order.total_price} RS` : '—'}
              </div>
            </div>
          </div>

          <div className="chose-actions">
            <button
              type="button"
              className="chose-circle-btn"
              onClick={handleReject}
              aria-label="Reject order"
            >
              <img src={iconReject} alt="Reject" className="chose-circle-btn__icon" />
            </button>

            <button
              type="button"
              className="chose-circle-btn"
              onClick={handleClaim}
              aria-label="Claim order"
            >
              <img src={iconAccept} alt="Accept" className="chose-circle-btn__icon chose-circle-btn__icon--accept" />
            </button>
          </div>
        </>
      )}

      <BottomNav />
    </div>
  );
}

export default OrderConfirmationPage;
