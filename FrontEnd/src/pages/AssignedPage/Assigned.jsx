import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import BottomNav from '../../components/BottomNav/BottomNav';
import LoadingPixel from '../../components/LoadingPixel/LoadingPixel';
import avatarImg from '../../assets/figma/avatar.png';
import sliderDot from '../../assets/figma/slider_dot.svg';
import { getOrderID, getStore } from '../../utils/auth';
import { getDelivererInfo } from '../../api/deliverer';
import { onRealtime } from '../../api/socket.js';
import { getStatus } from '../../api/orders';
import '../OrderConfirmation/OrderConfirmation.css';
import './Assigned.css';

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

export default function AssignedPage() {
  const navigate = useNavigate();
  const [deliverData, setDelivererData] = useState(null);
  const [order, setOrder] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const order_id = getOrderID();
  const store = getStore() || 'Gen Store';

  useEffect(() => {
    if (!order_id) {
      setLoading(false);
      return;
    }

    const fetchInfo = async () => {
      try {
        const [delivererRes, orderRes] = await Promise.all([
          getDelivererInfo(order_id),
          getStatus(order_id),
        ]);
        const dInfo = delivererRes?.deliverer_info ?? delivererRes;
        const oInfo = orderRes?.order_status ?? orderRes;
        setDelivererData(dInfo);
        setOrder(oInfo);
        setLoading(false);

        if (dInfo?.status === 'picked_up' || oInfo?.status === 'picked_up') {
          navigate('/order/customer/picked');
        } else if (dInfo?.status === 'delivered' || oInfo?.status === 'delivered') {
          navigate('/order/customer/delivered');
        }
      } catch (err) {
        setError('Failed to fetch deliverer info');
        setLoading(false);
      }
    };

    fetchInfo();
    const interval = setInterval(fetchInfo, 5000);
    const off = onRealtime(['order:statusUpdated'], fetchInfo);
    return () => {
      clearInterval(interval);
      off();
    };
  }, [order_id, navigate]);

  const items = parseItemLines(order?.special_instructions);

  return (
    <div className="figma-screen assigned-screen">
      <h1 className="figma-heading assigned-screen__title">
        GOOD NEWS<br />Found THEM!!!
      </h1>

      {loading && <LoadingPixel />}
      {error && <div className="error-panel">{error}</div>}

      {!loading && !error && (
        <>
          <div
            className="chose-card-wrap assigned-screen__card-wrap"
            onClick={() => navigate('/order/customer/picked')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') navigate('/order/customer/picked');
            }}
            title="Tap to view deliverer contact details"
          >
            <div className="chose-card__avatar-badge">
              <img src={avatarImg} alt="Deliverer avatar" className="chose-card__avatar-img" />
            </div>

            <div className="chose-card assigned-screen__card">
              <h2 className="assigned-screen__store">
                {order?.pickup_location || store}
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
                    <span>{deliverData?.deliverer_name || 'Deliverer assigned'}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="assigned-progress" aria-label="Order progress">
            <div className="assigned-progress__track">
              <div className="assigned-progress__fill" />
              <img
                src={sliderDot}
                alt=""
                aria-hidden="true"
                className="assigned-progress__dot"
              />
            </div>
          </div>
        </>
      )}

      <BottomNav />
    </div>
  );
}
