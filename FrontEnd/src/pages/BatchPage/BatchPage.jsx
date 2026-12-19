import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import BottomNav from '../../components/BottomNav/BottomNav';
import LoadingPixel from '../../components/LoadingPixel/LoadingPixel';
import { getBatch, acceptBatch, startBatch, completeBatchStop } from '../../api/deliverer.js';
import { onRealtime } from '../../api/socket.js';
import { getDelivererIdFromToken } from '../../utils/auth.js';
import '../ErrorPanel/ErrorPanel.css';
import './BatchPage.css';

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
    const interval = setInterval(load, 5000);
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
      setError((err.message || 'ACTION FAILED').toUpperCase());
    } finally {
      setBusy(false);
    }
  };

  const mine = batch && batch.deliverer_id === me;
  const ownsStop = batch?.orders?.some((o) => o.customer_id === me);

  return (
    <div className="figma-screen batch-screen">
      <h1 className="figma-heading batch-screen__title">Batch #{id}</h1>

      {loading && <LoadingPixel />}
      {error && <div className="error-panel">{error}</div>}

      {!loading && batch && (
        <div className="figma-two-col">
          <div className="figma-panel">
            <div className="figma-panel__row">
              <span className="figma-panel__label">Zone</span>
              <span>{batch.groupname}</span>
            </div>
            <div className="figma-panel__row">
              <span className="figma-panel__label">Stops</span>
              <span>{batch.orders.length}</span>
            </div>
            <div className="figma-panel__row">
              <span className="figma-panel__label">Total</span>
              <span>Rs {batch.total_price}</span>
            </div>
            <div className="figma-panel__row">
              <span className="figma-panel__label">Status</span>
              <span className="batch-status-pill">{batch.status}</span>
            </div>

            <div className="batch-actions">
              {batch.status === 'pending' && !ownsStop && (
                <button
                  type="button"
                  className="figma-red-btn"
                  disabled={busy}
                  onClick={() => run(() => acceptBatch(id))}
                >
                  {busy ? 'Working...' : 'Accept Batch'}
                </button>
              )}
              {batch.status === 'pending' && ownsStop && (
                <p className="batch-note">You cannot accept a batch containing your own order.</p>
              )}
              {batch.status === 'assigned' && mine && (
                <button
                  type="button"
                  className="figma-red-btn"
                  disabled={busy}
                  onClick={() => run(() => startBatch(id))}
                >
                  {busy ? 'Working...' : 'Start Batch (Picked Up)'}
                </button>
              )}
              {batch.status === 'assigned' && !mine && (
                <p className="batch-note">Batch already taken.</p>
              )}
              {batch.status === 'completed' && (
                <button
                  type="button"
                  className="figma-red-btn"
                  onClick={() => navigate('/home/deliverer')}
                >
                  Batch Complete — Home
                </button>
              )}
            </div>
          </div>

          <div className="figma-panel">
            <h2 className="batch-stops-title">Stops (Route Order)</h2>
            <div className="batch-stops-list">
              {batch.orders.map((o) => (
                <div key={o.order_id} className="batch-stop-card">
                  <div className="batch-stop-card__info">
                    <span className="batch-stop-card__hostel">
                      {o.delivery_sequence}. {o.delivery_hostel}
                      {o.delivery_room ? ` (${o.delivery_room})` : ''}
                    </span>
                    <span className="batch-stop-card__sub">
                      From {o.pickup_location} · {o.status}
                    </span>
                  </div>
                  {mine && batch.status === 'in_progress' && o.status === 'picked_up' && (
                    <button
                      type="button"
                      className="batch-stop-card__btn"
                      disabled={busy}
                      onClick={() => run(() => completeBatchStop(o.order_id))}
                    >
                      Delivered
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <BottomNav />
    </div>
  );
}

export default BatchPage;
