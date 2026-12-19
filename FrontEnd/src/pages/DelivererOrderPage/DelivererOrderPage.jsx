import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import BottomNav from "../../components/BottomNav/BottomNav";
import { updateOrderStatus } from "../../api/deliverer";
import { getStatus } from "../../api/orders";
import "./DelivererOrderPage.css";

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
          const lines = o.items?.length
            ? o.items.map((i) => `${i.quantity}x ${i.name}`)
            : String(o.special_instructions || "")
                .split(/\r?\n/)
                .map((l) => l.trim())
                .filter(Boolean);
          setOrder({
            ...o,
            store: o.pickup_location,
            delivery_location: [o.delivery_hostel, o.delivery_room]
              .filter(Boolean)
              .join(", Room "),
            instructions: o.special_instructions,
            items: lines,
          });
          setLoading(false);
        }
      })
      .catch(() => {
        if (mounted) {
          setError("Failed to load order details.");
          setLoading(false);
        }
      });
    return () => {
      mounted = false;
    };
  }, [id]);

  const handleAction = async () => {
    if (!order) return;

    setActionLoading(true);
    setError(null);
    let newStatus = order.status;

    if (order.status === "claimed") newStatus = "picked_up";
    else if (order.status === "picked_up") newStatus = "delivered";

    try {
      await updateOrderStatus(id, newStatus);
      if (newStatus === "delivered") {
        navigate("/orderDelivered");
      } else {
        setOrder({ ...order, status: newStatus });
      }
    } catch (err) {
      setError(err.message || "Failed to update order status.");
    } finally {
      setActionLoading(false);
    }
  };

  const getActionText = () => {
    if (order?.status === "claimed") return "Mark as Picked Up";
    if (order?.status === "picked_up") return "Mark as Delivered";
    if (order?.status === "delivered") return "Completed";
    return "Update Status";
  };

  return (
    <div className="figma-screen deliv-order-screen">
      <div className="deliv-order-header">
        <h1 className="figma-heading">Order #{id}</h1>
        {order?.store && <p className="deliv-order-sub">{order.store}</p>}
      </div>

      {error && (
        <div className="figma-panel deliv-order-error">
          <p>{error}</p>
        </div>
      )}

      {loading ? (
        <div className="figma-panel deliv-order-loading">
          <p>Loading order details...</p>
        </div>
      ) : (
        order && (
          <div className="figma-two-col deliv-order-grid">
            {/* Left Panel: Delivery Details & Action */}
            <div className="figma-panel deliv-details-panel">
              <div className="deliv-panel-top">
                <span className="deliv-eyebrow">DELIVERY DETAILS</span>
                <span className={`deliv-status-badge deliv-status-badge--${order.status}`}>
                  {String(order.status || "").replace("_", " ").toUpperCase()}
                </span>
              </div>

              <div className="deliv-info-list">
                <div className="figma-panel__row">
                  <span className="figma-panel__label">Store</span>
                  <span className="deliv-info-val">{order.store || "-"}</span>
                </div>
                <div className="figma-panel__row">
                  <span className="figma-panel__label">Customer</span>
                  <span className="deliv-info-val">{order.customer_name || "-"}</span>
                </div>
                <div className="figma-panel__row">
                  <span className="figma-panel__label">Location</span>
                  <span className="deliv-info-val">{order.delivery_location || "-"}</span>
                </div>
                <div className="figma-panel__row">
                  <span className="figma-panel__label">Notes</span>
                  <span className="deliv-info-val">{order.instructions || "-"}</span>
                </div>
              </div>

              <button
                type="button"
                className="figma-red-btn deliv-action-btn"
                onClick={handleAction}
                disabled={order.status === "delivered" || actionLoading}
              >
                {actionLoading ? "Updating..." : getActionText()}
              </button>
            </div>

            {/* Right Panel: Items List */}
            <div className="figma-panel deliv-items-panel">
              <span className="deliv-eyebrow">ORDER ITEMS</span>
              {order.items?.length > 0 ? (
                <ul className="deliv-items-list">
                  {order.items.map((item, idx) => (
                    <li key={idx} className="deliv-item-row">
                      <span className="deliv-item-bullet" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="deliv-empty-items">No itemized details provided.</p>
              )}
            </div>
          </div>
        )
      )}

      <BottomNav />
    </div>
  );
}

export default DelivererOrderPage;
