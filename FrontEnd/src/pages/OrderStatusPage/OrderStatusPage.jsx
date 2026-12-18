import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import NavBar from '../../components/NavBar/NavBar';
import StatusBar from '../../components/StatusBar/StatusBar';
import LoadingPixel from '../../components/LoadingPixel/LoadingPixel';
import { getStatus, cancelOrder } from "../../api/orders";
import { onRealtime } from "../../api/socket.js";
import './OrderStatusPage.css';

function OrderStatusPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  useEffect(() => {
    let mounted = true;
    
    const fetchStatus = () => {
      getStatus(id)
        .then((data) => {
          if (mounted) {
            const orderData = data?.order_status ?? data;
            setOrder(orderData);
            setLoading(false);
          }
        })
        .catch(() => {
          if (mounted) {
            setError('FAILED TO FETCH STATUS.');
            setLoading(false);
          }
        });
    };

    fetchStatus();
    const interval = setInterval(fetchStatus, 5000);
    const off = onRealtime(['order:claimed', 'order:statusUpdated'], fetchStatus);

    return () => {
      mounted = false;
      clearInterval(interval);
      off();
    };
  }, [id]);

  const handleCancel = async () => {
    setLoading(true);
    try {
      await cancelOrder(id);
      navigate('/home');
    } catch (err) {
      setError((err.message || 'FAILED TO CANCEL.').toUpperCase());
      setLoading(false);
    }
  };

  if (loading && !order) return <LoadingPixel />;

  return (
    <div className="page-container">
      <NavBar title={order?.store || 'ORDER'} />

      <div className="page-content" style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: '24px' }}>
        {error && <div className="error-panel">{error}</div>}

        <p className="section-label">ORDER ID: {id}</p>
        
        {order && <StatusBar currentStatus={order.status} />}

        {order?.deliverer_name && (
          <div className="deliverer-info-container">
            <p className="section-label">YOUR DELIVERER</p>
            <div className="deliverer-mini-card">
              <div className="deliverer-avatar-mini">
                 <div className="avatar-placeholder-mini" />
              </div>
              <p className="deliverer-name-mini">{order.deliverer_name}</p>
            </div>
          </div>
        )}

        <div className="order-actions">
          <button className="btn-chat" disabled>CHAT (SOON)</button>
          
          {order?.status === 'open' && (
            <button className="btn-cancel" onClick={handleCancel}>
              CANCEL ORDER
            </button>
          )}
        </div>

      </div>
    </div>
  );
}

export default OrderStatusPage;
