import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import BottomNav from '../../components/BottomNav/BottomNav';
import OrderCard from '../../components/OrderCard/OrderCard';
import LoadingPixel from '../../components/LoadingPixel/LoadingPixel';
import avatarImg from '../../assets/figma/avatar.png';
import { getFeed, getAvailableBatches } from '../../api/deliverer.js';
import { onRealtime } from '../../api/socket.js';
import { storeOrderID } from '../../utils/auth';
import '../ErrorPanel/ErrorPanel.css';
import './DelivererFeedPage.css';

function DelivererFeedPage() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchParams] = useSearchParams();
  const location = searchParams.get('location') || 'GEN. STORE';

  useEffect(() => {
    let isActive = true;
    setLoading(true);
    setError(null);

    const fetchFeed = async () => {
      try {
        const ordersData = await getFeed(location);
        const batchesData = await getAvailableBatches();
        if (isActive) {
          setOrders(Array.isArray(ordersData) ? ordersData : []);
          setBatches(batchesData?.batches || []);
          setLoading(false);
        }
      } catch (err) {
        console.error(err);
        if (isActive) {
          setError('FAILED TO LOAD RECENT ORDERS.');
          setLoading(false);
        }
      }
    };

    fetchFeed();
    // REST polling is the fallback; socket events just make it refresh sooner
    const interval = setInterval(fetchFeed, 5000);
    const off = onRealtime(['order:created', 'order:claimed', 'order:statusUpdated', 'batch:updated'], fetchFeed);
    return () => {
      isActive = false;
      clearInterval(interval);
      off();
    };
  }, [location]);

  const handleClaim = (orderId) => {
    storeOrderID(orderId);
    navigate(`/order-confirmation/${orderId}`);
  };

  return (
    <div className="figma-screen feed-screen">
      <h1 className="figma-heading feed-screen__title">
        Available<br />orders
      </h1>

      <div className="feed-screen__list">
        {loading && orders.length === 0 && batches.length === 0 && <LoadingPixel />}

        {error && <div className="error-panel">{error}</div>}

        {!error &&
          orders.map((order) => (
            <OrderCard
              key={order.order_id}
              order={order}
              onClaim={() => handleClaim(order.order_id)}
            />
          ))}

        {!error &&
          batches.map((batch) => (
            <button
              key={`batch-${batch.batch_id}`}
              type="button"
              className="figma-order-card"
              onClick={() => navigate(`/batch/${batch.batch_id}`)}
            >
              <div className="figma-order-card__info">
                <span className="figma-order-card__id">BATCH #{batch.batch_id}</span>
                <span className="figma-order-card__meta">Rs {batch.total_price}</span>
                <span className="figma-order-card__meta">{batch.groupname}</span>
              </div>
              <div className="figma-order-card__avatar-wrap">
                <img src={avatarImg} alt="Batch" className="figma-order-card__avatar" />
              </div>
            </button>
          ))}

        {!loading && !error && orders.length === 0 && batches.length === 0 && (
          <p className="feed-screen__empty">No open orders for {location} yet</p>
        )}
      </div>

      <BottomNav />
    </div>
  );
}

export default DelivererFeedPage;
