import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getStatus, updateOrderStatus } from '../../api/orders';
import { getOrderID } from '../../utils/auth';
import BottomNav from '../../components/BottomNav/BottomNav';
import LoadingPixel from '../../components/LoadingPixel/LoadingPixel';
import avatarImg from '../../assets/figma/avatar.png';
import '../OrderConfirmation/OrderConfirmation.css';
import './OrderConfirmed.css';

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

function OrderConfirmedPage() {
  const navigate = useNavigate();
  const orderId = getOrderID();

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

  const handlePickedUp = async () => {
    try {
      await updateOrderStatus(orderId, 'picked_up');
      navigate('/order/deliverer/picked');
    } catch (err) {
      setError('FAILED TO UPDATE STATUS');
    }
  };

  const items = parseItemLines(order?.special_instructions);

  return (
    <div className="figma-screen confirmed-screen">
      <h1 className="figma-heading confirmed-screen__title">
        Order<br />Confirmed
      </h1>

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
                {order.delivery_room ? ` (${order.delivery_room})` : ''}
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

          <button
            type="button"
            className="figma-dark-btn confirmed-screen__pickup-btn"
            onClick={handlePickedUp}
          >
            Picked up
          </button>
        </>
      )}

      <BottomNav />
    </div>
  );
}

export default OrderConfirmedPage;
