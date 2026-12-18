import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import NavBar from '../../components/NavBar/NavBar';
import LoadingPixel from '../../components/LoadingPixel/LoadingPixel';
import { getBatch, acceptBatch, startBatch, completeBatchStop } from '../../api/deliverer.js';
import { onRealtime } from '../../api/socket.js';
import { getDelivererIdFromToken } from '../../utils/auth.js';
import '../DelivererOrderPage/DelivererOrderPage.css';
import '../ErrorPanel/ErrorPanel.css';
import './BatchPage.css';

// Deliverer view of one zone batch: ordered stops + accept / start / complete.
function BatchPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const me = Number(getDelivererIdFromToken());

  const [batch, setBatch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await getBatch(id);
      setBatch(data.batch);
      setError((prev) => (prev === 'FAILED TO LOAD BATCH.' ? null : prev));
    } catch {
      setError('FAILED TO LOAD BATCH.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
    const interval = setInterval(load, 5000); // REST fallback (REQ-CLM-006)
    const off = onRealtime(['batch:updated', 'order:statusUpdated', 'order:claimed'], load);
    return () => {
      clearInterval(interval);
      off();
    };
  }, [load]);

  const run = async (fn) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      await load();
    } catch (err) {
      setError(err.message.toUpperCase());
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingPixel />;

  const mine = batch && batch.deliverer_id === me;
  const ownsStop = batch?.orders?.some((o) => o.customer_id === me);

  return (
    <div className="page-container">
      <NavBar title={`BATCH ${id}`} />

      <div className="page-content" style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: '24px' }}>
        {error && <div className="error-panel">{error}</div>}

        {batch && (
          <>
            <div className="delivery-details-card">
              <p className="detail-row"><span className="detail-label">ZONE:</span> {batch.groupname}</p>
              <p className="detail-row"><span className="detail-label">STOPS:</span> {batch.orders.length}</p>
              <p className="detail-row"><span className="detail-label">TOTAL:</span> Rs {batch.total_price}</p>
              <p className="detail-row"><span className="detail-label">STATUS:</span> {batch.status}</p>
            </div>

            <p className="section-label">STOPS (IN ROUTE ORDER)</p>
            <div className="items-list">
              {batch.orders.map((o) => (
                <div key={o.order_id} className="batch-stop">
                  <span>
                    {o.delivery_sequence}. {o.delivery_hostel}
                    {o.delivery_room ? ` (${o.delivery_room})` : ''} - from {o.pickup_location}
                  </span>
                  <span className="batch-stop__status">{o.status}</span>
                  {mine && batch.status === 'in_progress' && o.status === 'picked_up' && (
                    <button
                      type="button"
                      className="action-btn batch-stop__btn"
                      disabled={busy}
                      onClick={() => run(() => completeBatchStop(o.order_id))}
                    >
                      DELIVERED
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="order-actions">
              {batch.status === 'pending' && !ownsStop && (
                <button className="action-btn" disabled={busy} onClick={() => run(() => acceptBatch(id))}>
                  {busy ? 'WORKING...' : 'ACCEPT BATCH'}
                </button>
              )}
              {batch.status === 'pending' && ownsStop && (
                <p className="muted-text">YOU CANNOT ACCEPT A BATCH CONTAINING YOUR OWN ORDER</p>
              )}
              {batch.status === 'assigned' && mine && (
                <button className="action-btn" disabled={busy} onClick={() => run(() => startBatch(id))}>
                  {busy ? 'WORKING...' : 'START BATCH (PICKED UP)'}
                </button>
              )}
              {batch.status === 'assigned' && !mine && (
                <p className="muted-text">BATCH ALREADY TAKEN</p>
              )}
              {batch.status === 'completed' && (
                <button className="action-btn" onClick={() => navigate('/home/deliverer')}>
                  BATCH COMPLETE - HOME
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default BatchPage;
