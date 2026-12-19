import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import BottomNav from '../../components/BottomNav/BottomNav';
import LoadingPixel from '../../components/LoadingPixel/LoadingPixel';
import mascot from '../../assets/figma/mascot.png';
import { getStatus, updateOrderStatus } from '../../api/orders';
import { getOrderID, setTime } from '../../utils/auth';
import './OrderPickedUp.css';

function formatTimer(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function OrderPickedUpPage() {
  const navigate = useNavigate();
  const orderId = getOrderID();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [seconds, setSeconds] = useState(0);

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
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();
  }, [orderId]);

  useEffect(() => {
    const interval = setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    setTime(seconds);
  }, [seconds]);

  const handleDelivered = async (e) => {
    e.preventDefault();
    try {
      await updateOrderStatus(orderId, 'delivered');
      navigate('/order/delivered');
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="figma-screen picked-deliverer-screen">
      <h1 className="figma-heading picked-deliverer__title">Order Picked Up</h1>

      {loading && <LoadingPixel />}

      {!loading && order && (
        <div className="figma-panel picked-deliverer__card">
          <img src={mascot} alt="On the way" className="picked-deliverer__mascot" />
          <div className="figma-panel__row">
            <span className="figma-panel__label">Pickup</span>
            <span>{order.pickup_location}</span>
          </div>
          <div className="figma-panel__row">
            <span className="figma-panel__label">Dropoff</span>
            <span>
              {order.delivery_hostel}
              {order.delivery_room ? ` (${order.delivery_room})` : ''}
            </span>
          </div>
          <div className="picked-deliverer__timer">
            <span className="figma-panel__label">ELAPSED TIME</span>
            <span className="picked-deliverer__clock">{formatTimer(seconds)}</span>
          </div>

          <button
            type="button"
            className="figma-red-btn picked-deliverer__btn"
            onClick={handleDelivered}
          >
            Mark as Delivered
          </button>
        </div>
      )}

      <BottomNav />
    </div>
  );
}

export default OrderPickedUpPage;
