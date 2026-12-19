import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getStatus } from "../../api/orders";
import { getOrderID, getTime } from "../../utils/auth";
import BottomNav from "../../components/BottomNav/BottomNav";
import mascotImg from "../../assets/figma/mascot.png";
import "./OrderDelivered.css";

// Deliverer post-delivery celebration screen
function OrderDeliveredPage() {
    const navigate = useNavigate();
    const orderId = getOrderID();
    const elapsedTime = getTime();

    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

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
                setLoading(false);
            } catch (err) {
                setError("Failed to load order details.");
                setLoading(false);
            }
        };

        fetchOrder();
    }, [orderId]);

    const handleBackToDelivererHome = () => {
        navigate("/home/deliverer");
    };

    return (
        <div className="figma-screen delivered-screen">
            <h1 className="figma-heading">Order Delivered</h1>

            <div className="delivered-wrapper">
                {loading && (
                    <div className="figma-panel delivered-card-panel">
                        <p className="delivered-status-text">Loading order summary...</p>
                    </div>
                )}

                {!loading && error && (
                    <div className="figma-panel delivered-card-panel">
                        <p className="delivered-error-text">{error}</p>
                        <button
                            type="button"
                            className="figma-red-btn delivered-back-btn"
                            onClick={handleBackToDelivererHome}
                        >
                            Back to Feed
                        </button>
                    </div>
                )}

                {!loading && !error && !order && (
                    <div className="figma-panel delivered-card-panel">
                        <p className="delivered-status-text">No recent delivered order found.</p>
                        <button
                            type="button"
                            className="figma-red-btn delivered-back-btn"
                            onClick={handleBackToDelivererHome}
                        >
                            Back to Feed
                        </button>
                    </div>
                )}

                {!loading && !error && order && (
                    <div className="figma-panel delivered-card-panel">
                        <img
                            src={mascotImg}
                            alt="GIKIGo Mascot"
                            className="delivered-mascot"
                        />

                        <span className="delivered-badge">COMPLETED</span>

                        <h2 className="delivered-store-name">
                            {order.pickup_location || "Campus Store"}
                        </h2>

                        <div className="delivered-time-box">
                            <span className="delivered-time-label">TIME TAKEN</span>
                            <span className="delivered-time-value">
                                {elapsedTime || "Delivered"}
                            </span>
                        </div>

                        <p className="delivered-quote">
                            &ldquo;That&apos;s a new high, champ!&rdquo;
                        </p>

                        <button
                            type="button"
                            className="figma-red-btn delivered-back-btn"
                            onClick={handleBackToDelivererHome}
                        >
                            Back to Feed
                        </button>
                    </div>
                )}
            </div>

            <BottomNav />
        </div>
    );
}

export default OrderDeliveredPage;
