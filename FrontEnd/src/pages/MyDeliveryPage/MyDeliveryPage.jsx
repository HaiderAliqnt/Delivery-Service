import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import BottomNav from '../../components/BottomNav/BottomNav';
import OrderCard from '../../components/OrderCard/OrderCard';
import LoadingPixel from '../../components/LoadingPixel/LoadingPixel';
import avatarImg from '../../assets/figma/avatar.png';
import { getDelivererIdFromToken, storeOrderID } from '../../utils/auth';
import { getMyBatches } from '../../api/deliverer.js';
import { onRealtime } from '../../api/socket.js';
import { getMyOpenDeliveries, getStatus } from '../../api/orders.js';
import '../ErrorPanel/ErrorPanel.css';
import '../DelivererFeedPage/DelivererFeedPage.css';
import './MyDeliveryPage.css';

function MyDeliveryPage() {
  const navigate = useNavigate();
  const user_id = getDelivererIdFromToken();

  const [orders, setOrders] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!user_id) {
      setOrders([]);
      setLoading(false);
      return;
    }

    let isActive = true;
    setLoading(true);
    setError(null);

    const fetchMyOrders = async () => {
      try {
        const data = await getMyOpenDeliveries(user_id);
        const batchData = await getMyBatches().catch(() => ({ batches: [] }));

        if (isActive) {
          setOrders((data.orders || []).filter((o) => !o.batch_id));
          setBatches(batchData.batches || []);
          setLoading(false);
        }
      } catch (err) {
        console.error(err);
        if (isActive) {
          setError('FAILED TO LOAD YOUR DELIVERIES.');
          setLoading(false);
        }
      }
    };

    fetchMyOrders();
    const interval = setInterval(fetchMyOrders, 5000);
    const off = onRealtime(['order:claimed', 'order:statusUpdated', 'batch:updated'], fetchMyOrders);

    return () => {
      isActive = false;
      clearInterval(interval);
      off();
    };
  }, [user_id]);

  const handleOrderClick = async (orderId) => {
    try {
      storeOrderID(orderId);
      const data = await getStatus(orderId);
      const status = data?.order_status?.status ?? data?.status;

      switch (status) {
        case 'claimed':
          navigate('/orderConfirmed');
          break;
        case 'picked_up':
          navigate('/order/deliverer/picked');
          break;
        case 'delivered':
          navigate('/order/delivered');
          break;
        default:
          break;
      }
    } catch (err) {
      console.error('Failed to navigate order:', err);
    }
  };

  return (
    <div className="figma-screen feed-screen">
      <h1 className="figma-heading feed-screen__title">My Deliveries</h1>

      <div className="feed-screen__list">
        {loading && orders.length === 0 && batches.length === 0 && <LoadingPixel />}

        {error && <div className="error-panel">{error}</div>}

        {!loading && !error && orders.length === 0 && batches.length === 0 && (
          <div className="empty-state-card">
            <p className="empty-state-card__text">No ongoing deliveries yet</p>
            <button
              type="button"
              className="figma-dark-btn empty-state-card__btn"
              onClick={() => navigate('/home/deliverer')}
            >
              Find Orders
            </button>
          </div>
        )}

        {!error &&
          batches.map((b) => (
            <button
              key={`batch-${b.batch_id}`}
              type="button"
              className="figma-order-card"
              onClick={() => navigate(`/batch/${b.batch_id}`)}
            >
              <div className="figma-order-card__info">
                <span className="figma-order-card__id">BATCH #{b.batch_id}</span>
                <span className="figma-order-card__meta">Rs {b.total_price}</span>
                <span className="figma-order-card__meta">
                  {b.groupname} · {b.status}
                </span>
              </div>
              <div className="figma-order-card__avatar-wrap">
                <img src={avatarImg} alt="Batch" className="figma-order-card__avatar" />
              </div>
            </button>
          ))}

        {!error &&
          orders.map((order) => (
            <OrderCard
              key={order.order_id}
              order={order}
              onClaim={() => handleOrderClick(order.order_id)}
            />
          ))}
      </div>

      <BottomNav />
    </div>
  );
}

export default MyDeliveryPage;
