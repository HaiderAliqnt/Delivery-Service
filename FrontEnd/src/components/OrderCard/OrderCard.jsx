import React from 'react';
import avatarImg from '../../assets/figma/avatar.png';
import './OrderCard.css';

function OrderCard({ order, onClaim }) {
  const orderId = order?.order_id ?? '—';
  const totalPrice = order?.total_price ? `Rs ${order.total_price}` : 'total price';
  const hostel = order?.delivery_hostel || 'hostel 10';

  return (
    <button
      type="button"
      className="figma-order-card"
      onClick={() => onClaim && onClaim(orderId)}
    >
      <div className="figma-order-card__info">
        <span className="figma-order-card__id">ORDER #{orderId}</span>
        <span className="figma-order-card__meta">{totalPrice}</span>
        <span className="figma-order-card__meta">{hostel}</span>
      </div>

      <div className="figma-order-card__avatar-wrap">
        <img src={avatarImg} alt="Customer avatar" className="figma-order-card__avatar" />
      </div>
    </button>
  );
}

export default OrderCard;
