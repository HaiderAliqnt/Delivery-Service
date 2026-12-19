import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import BottomNav from "../../components/BottomNav/BottomNav";
import { getStatus, cancelOrder } from "../../api/orders";
import { onRealtime } from "../../api/socket.js";
import avatarImg from "../../assets/figma/avatar.png";
import "./OrderStatusPage.css";

const STEPS = [
  { key: "open", label: "Open" },
  { key: "claimed", label: "Claimed" },
  { key: "picked_up", label: "Picked Up" },
  { key: "delivered", label: "Delivered" },
];

function OrderStatusPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;

    const fetchStatus = () => {
      getStatus(id)
        .then((data) => {
          if (mounted) {
            const orderData = data?.order_status ?? data;
            setOrder(orderData);
            setError(null);
            setLoading(false);
          }
        })
        .catch(() => {
          if (mounted) {
            setError("Failed to fetch order status.");
            setLoading(false);
          }
        });
    };

    fetchStatus();
    const interval = setInterval(fetchStatus, 5000);
    const off = onRealtime(["order:claimed", "order:statusUpdated"], fetchStatus);

    return () => {
      mounted = false;
      clearInterval(interval);
      off();
    };
  }, [id]);

  const handleCancel = async () => {
    setCancelling(true);
    setError(null);
    try {
      await cancelOrder(id);
      navigate("/home");
    } catch (err) {
      setError(err.message || "Failed to cancel order.");
      setCancelling(false);
    }
  };

  const currentStatus = String(order?.status || "open").toLowerCase();
  const currentStepIdx = STEPS.findIndex((s) => s.key === currentStatus);
  const isCancelled = currentStatus === "cancelled";

  return (
    <div className="figma-screen order-status-screen">
      <div className="order-status-header">
        <h1 className="figma-heading">
          {order?.pickup_location || order?.store || `Order #${id}`}
        </h1>
        <p className="order-status-id">Order ID: #{id}</p>
      </div>

      <div className="order-status-body">
        {error && (
          <div className="figma-panel order-status-error">
            <p>{error}</p>
          </div>
        )}

        {loading && !order ? (
          <div className="figma-panel order-status-card">
            <p className="order-status-muted">Loading order status...</p>
          </div>
        ) : (
          <div className="figma-panel order-status-card">
            <div className="order-status-top-row">
              <span className="order-status-eyebrow">LIVE TRACKING</span>
              <span className={`order-status-pill order-status-pill--${currentStatus}`}>
                {currentStatus.replace("_", " ").toUpperCase()}
              </span>
            </div>

            {isCancelled ? (
              <div className="order-cancelled-banner">
                This order has been cancelled.
              </div>
            ) : (
              <div className="order-stepper" aria-label="Order progress">
                {STEPS.map((step, idx) => {
                  const isDone = currentStepIdx >= idx;
                  const isCurrent = currentStepIdx === idx;
                  return (
                    <div
                      key={step.key}
                      className={`order-step${isDone ? " order-step--done" : ""}${
                        isCurrent ? " order-step--current" : ""
                      }`}
                    >
                      <div className="order-step__dot">{isDone ? "✓" : idx + 1}</div>
                      <span className="order-step__label">{step.label}</span>
                    </div>
                  );
                })}
              </div>
            )}

            {order?.deliverer_name && (
              <div className="order-deliverer-box">
                <span className="order-status-eyebrow">YOUR DELIVERER</span>
                <div className="order-deliverer-row">
                  <img
                    src={avatarImg}
                    alt={order.deliverer_name}
                    className="order-deliverer-avatar"
                  />
                  <div className="order-deliverer-meta">
                    <span className="order-deliverer-name">{order.deliverer_name}</span>
                    <span className="order-deliverer-sub">Assigned to your delivery</span>
                  </div>
                </div>
              </div>
            )}

            <div className="order-status-actions">
              <button
                type="button"
                className="figma-dark-btn order-status-btn"
                disabled
              >
                Chat (Soon)
              </button>

              {order?.status === "open" && (
                <button
                  type="button"
                  className="figma-red-btn order-status-btn"
                  onClick={handleCancel}
                  disabled={cancelling}
                >
                  {cancelling ? "Cancelling..." : "Cancel Order"}
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
}

export default OrderStatusPage;
