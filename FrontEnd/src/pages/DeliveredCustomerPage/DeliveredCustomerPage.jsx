import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import BottomNav from "../../components/BottomNav/BottomNav";
import mascotImg from "../../assets/figma/mascot.png";
import {
    getOrderID,
    getTime,
    getCustomerIdFromToken
} from "../../utils/auth";
import { getStatus, addRating } from "../../api/orders";
import "./DeliveredCustomerPage.css";

function DeliveredCustomerPage() {
    const navigate = useNavigate();
    const orderId = getOrderID();
    const reviewer_id = getCustomerIdFromToken();
    const time = getTime();

    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [score, setScore] = useState(0);
    const [feedback, setFeedback] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [message, setMessage] = useState("");
    const [messageType, setMessageType] = useState("");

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
                console.error(err);
                setLoading(false);
            }
        };

        fetchOrder();
    }, [orderId]);

    const handleSubmitRating = async () => {
        try {
            if (score === 0) {
                setMessage("Please select a star rating first.");
                setMessageType("error");
                return;
            }

            setSubmitting(true);
            setMessage("");

            await addRating({
                order_id: orderId,
                reviewer_id,
                reviewee_id: order.deliverer_id,
                score,
                feedback
            });

            setMessage("Rating submitted! Thank you.");
            setMessageType("success");
            setSubmitting(false);
        } catch (err) {
            console.error(err);
            setMessage("Failed to submit rating. Please try again.");
            setMessageType("error");
            setSubmitting(false);
        }
    };

    const returnBackHome = () => {
        navigate("/home");
    };

    return (
        <div className="figma-screen cust-delivered-screen">
            <h1 className="figma-heading">Order Delivered!</h1>

            {loading && (
                <div className="figma-panel cust-delivered-single">
                    <p className="cust-delivered-muted">Loading order details...</p>
                </div>
            )}

            {!loading && !order && (
                <div className="figma-panel cust-delivered-single">
                    <p className="cust-delivered-muted">No delivered order found.</p>
                    <button
                        type="button"
                        className="figma-red-btn"
                        onClick={returnBackHome}
                    >
                        Order Again
                    </button>
                </div>
            )}

            {!loading && order && (
                <div className="figma-two-col cust-delivered-grid">
                    {/* Left Panel: Order Summary */}
                    <div className="figma-panel cust-summary-panel">
                        <img
                            src={mascotImg}
                            alt="GIKIGo Mascot"
                            className="cust-delivered-mascot"
                        />

                        <span className="cust-delivered-badge">ORDER COMPLETE</span>

                        <h2 className="cust-store-name">
                            {order.pickup_location || "Campus Store"}
                        </h2>

                        <div className="cust-time-card">
                            <span className="cust-time-label">DELIVERY TIME</span>
                            <span className="cust-time-value">{time || "Completed"}</span>
                        </div>

                        <button
                            type="button"
                            className="figma-dark-btn cust-order-again-btn"
                            onClick={returnBackHome}
                        >
                            Order Again
                        </button>
                    </div>

                    {/* Right Panel: Rate Deliverer */}
                    <div className="figma-panel cust-rating-panel">
                        <span className="cust-section-eyebrow">FEEDBACK</span>
                        <h2 className="cust-rating-title">Rate Your Deliverer</h2>

                        <div className="cust-stars-row" role="radiogroup" aria-label="Deliverer rating">
                            {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                    key={star}
                                    type="button"
                                    className={`cust-star-btn${star <= score ? " cust-star-btn--active" : ""}`}
                                    onClick={() => setScore(star)}
                                    aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
                                >
                                    ★
                                </button>
                            ))}
                        </div>

                        <textarea
                            className="cust-feedback-input"
                            placeholder="Optional feedback for your deliverer..."
                            value={feedback}
                            onChange={(e) => setFeedback(e.target.value)}
                            rows={4}
                        />

                        <button
                            type="button"
                            className="figma-red-btn cust-submit-btn"
                            onClick={handleSubmitRating}
                            disabled={submitting}
                        >
                            {submitting ? "Submitting..." : "Submit Rating"}
                        </button>

                        {message && (
                            <p className={`cust-rating-msg cust-rating-msg--${messageType}`}>
                                {message}
                            </p>
                        )}
                    </div>
                </div>
            )}

            <BottomNav />
        </div>
    );
}

export default DeliveredCustomerPage;
