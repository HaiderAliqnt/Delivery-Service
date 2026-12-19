import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import BottomNav from '../../components/BottomNav/BottomNav';
import OrderCard from '../../components/OrderCard/OrderCard';
import LoadingPixel from '../../components/LoadingPixel/LoadingPixel';
import { getCustomerIdFromToken, storeOrderID } from '../../utils/auth';
import { getMyOpenOrders, getStatus } from '../../api/orders.js';
import '../ErrorPanel/ErrorPanel.css';
import '../DelivererFeedPage/DelivererFeedPage.css';
import '../MyDeliveryPage/MyDeliveryPage.css';
import './MyOrderPage.css';

function MyOrderPage() {
  const navigate = useNavigate();
  const user_id = getCustomerIdFromToken();

  const [orders, setOrders] = useState([]);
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
        const data = await getMyOpenOrders(user_id);
        if (isActive) {
          setOrders(data.orders || []);
          setLoading(false);
        }
      } catch (err) {
        console.error(err);
        if (isActive) {
          setError('FAILED TO LOAD YOUR ORDERS.');
          setLoading(false);
        }
      }
    };

    fetchMyOrders();
    const interval = setInterval(fetchMyOrders, 5000);
    return () => {
      isActive = false;
      clearInterval(interval);
    };
  }, [user_id]);

  const handleOrderClick = async (orderId) => {
    try {
      storeOrderID(orderId);
      const data = await getStatus(orderId);
      const status = data?.order_status?.status ?? data?.status;

      switch (status) {
        case 'open':
          navigate('/order/searching');
          break;
        case 'claimed':
          navigate('/order/assigned');
          break;
        case 'picked_up':
          navigate('/order/customer/picked');
          break;
        case 'delivered':
          navigate('/order/customer/delivered');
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
      <h1 className="figma-heading feed-screen__title">My Orders</h1>

      <div className="feed-screen__list">
        {loading && orders.length === 0 && <LoadingPixel />}

        {error && <div className="error-panel">{error}</div>}

        {!loading && !error && orders.length === 0 && (
          <div className="empty-state-card">
            <p className="empty-state-card__text">No ongoing orders yet</p>
            <button
              type="button"
              className="figma-dark-btn empty-state-card__btn"
              onClick={() => navigate('/home')}
            >
              Place an Order
            </button>
          </div>
        )}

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

export default MyOrderPage;
