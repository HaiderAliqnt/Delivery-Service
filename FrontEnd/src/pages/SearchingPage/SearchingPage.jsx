import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import BottomNav from '../../components/BottomNav/BottomNav';
import mascot from '../../assets/figma/mascot.png';
import { getStatus } from '../../api/orders';
import { onRealtime } from '../../api/socket.js';
import { getOrderID } from '../../utils/auth';
import './SearchingPage.css';

export default function SearchingPage() {
  const navigate = useNavigate();
  const orderId = getOrderID();
  const [order, setOrder] = useState(null);

  useEffect(() => {
    if (!orderId) return;

    const fetchOrder = async () => {
      try {
        const data = await getStatus(orderId);
        const orderData = data?.order_status ?? data;
        setOrder(orderData);

        if (orderData?.status === 'claimed') {
          navigate('/order/assigned');
        } else if (orderData?.status === 'picked_up') {
          navigate('/order/customer/picked');
        } else if (orderData?.status === 'delivered') {
          navigate('/order/customer/delivered');
        } else if (orderData?.status === 'cancelled') {
          navigate('/home');
        }
      } catch (err) {
        console.error('Error fetching order', err);
      }
    };

    fetchOrder();
    const interval = setInterval(fetchOrder, 3000);
    const off = onRealtime(['order:claimed', 'order:statusUpdated'], fetchOrder);
    return () => {
      clearInterval(interval);
      off();
    };
  }, [orderId, navigate]);

  return (
    <div className="figma-screen searching-screen">
      <h1 className="figma-heading searching-screen__title">
        Searching for a fellow to grab your order !!
      </h1>

      <div className="searching-screen__mascot-wrap">
        <img
          src={mascot}
          alt="Searching for deliverer"
          className="searching-screen__mascot"
        />
      </div>

      {order?.order_id && (
        <p className="searching-screen__order-tag">Order #{order.order_id}</p>
      )}

      <BottomNav />
    </div>
  );
}
