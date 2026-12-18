import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import NavBar from '../../components/NavBar/NavBar';
import LoadingPixel from '../../components/LoadingPixel/LoadingPixel';
import { updateOrderStatus } from "../../api/deliverer";
import { getStatus } from "../../api/orders";
import './DelivererOrderPage.css';
import "../ErrorPanel/ErrorPanel.css";

function DelivererOrderPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    getStatus(id)
      .then((data) => {
        if (mounted) {
          const o = data?.order_status ?? data;
          const lines = (o.items?.length
            ? o.items.map((i) => `${i.quantity}x ${i.name}`)
            : String(o.special_instructions || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean));
          setOrder({
            ...o,
            store: o.pickup_location,
            delivery_location: [o.delivery_hostel, o.delivery_room].filter(Boolean).join(', Room '),
            instructions: o.special_instructions,
            items: lines,
          });
          setLoading(false);
        }
      })
      .catch(() => {
        if (mounted) {
          setError('FAILED TO LOAD ORDER DETAILS.');
          setLoading(false);
        }
      });
    return () => (mounted = false);
  }, [id]);

  const handleAction = async () => {
    if (!order) return;
    
    setActionLoading(true);
    let newStatus = order.status;
    
    if (order.status === 'claimed') newStatus = 'picked_up';
    else if (order.status === 'picked_up') newStatus = 'delivered';

    try {
      await updateOrderStatus(id, newStatus);
      if (newStatus === 'delivered') {
        alert('DELIVERY COMPLETED!');
        navigate('/home/deliverer');
      } else {
        setOrder({ ...order, status: newStatus });
      }
    } catch (err) {
      setError((err.message || 'FAILED TO UPDATE STATUS.').toUpperCase());
    } finally {
      setActionLoading(false);
    }
  };

  const getActionText = () => {
    if (order?.status === 'claimed') return 'MARK AS PICKED UP';
    if (order?.status === 'picked_up') return 'MARK AS DELIVERED';
    if (order?.status === 'delivered') return 'COMPLETED';
    return 'UNKNOWN STATE';
  };

  if (loading) return <LoadingPixel />;

  return (
    <div className="page-container">
      <NavBar title={`ORDER ${id}`} />

      <div className="page-content" style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: '24px' }}>
        {error && <div className="error-panel">{error}</div>}

        {order && (
          <>
            <div className="delivery-details-card">
              <p className="detail-row"><span className="detail-label">STORE:</span> {order.store}</p>
              <p className="detail-row"><span className="detail-label">CUSTOMER:</span> {order.customer_name}</p>
              <p className="detail-row"><span className="detail-label">LOCATION:</span> {order.delivery_location}</p>
              <p className="detail-row"><span className="detail-label">NOTES:</span> {order.instructions || '-'}</p>
            </div>

            <p className="section-label">ITEMS</p>
            <div className="items-list">
              {order.items?.map((item, idx) => (
                <div key={idx} className="item-row">- {item}</div>
              ))}
            </div>

            <div className="status-indicator">
              STATUS: <span className="highlight-status">{order.status}</span>
            </div>

            <div className="order-actions">
              <button 
                className={`action-btn ${order.status === 'delivered' ? 'disabled' : ''}`}
                onClick={handleAction}
                disabled={order.status === 'delivered' || actionLoading}
              >
                {actionLoading ? 'UPDATING...' : getActionText()}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default DelivererOrderPage;
