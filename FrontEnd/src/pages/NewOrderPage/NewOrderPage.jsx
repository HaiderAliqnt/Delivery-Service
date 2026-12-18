import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import BottomNav from '../../components/BottomNav/BottomNav';
import LoadingPixel from '../../components/LoadingPixel/LoadingPixel';
import iconPlus from '../../assets/figma/icon_plus.png';
import dropdownTri from '../../assets/figma/dropdown_tri.svg';
import { createOrder, estimateOrder } from '../../api/orders';
import { getCustomerIdFromToken, getStore, storeOrderID } from '../../utils/auth';
import './NewOrderPage.css';

const CAMPUS_LOCATIONS = [
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'H8',
  'H9',
  'H10',
  'GH',
  'BB',
  'Library',
  'ACB',
];

function NewOrderPage() {
  const navigate = useNavigate();
  const store = getStore() || 'Gen Store';

  // 3-step wizard matching Figma frames 169:852 -> 170:898 -> 170:939
  const [step, setStep] = useState(1);
  const [items, setItems] = useState([
    { name: '', qty: '' },
    { name: '', qty: '' },
    { name: '', qty: '' },
  ]);
  const [dropLocation, setDropLocation] = useState('');
  const [roomNumber, setRoomNumber] = useState('');
  const [estimatedTotal, setEstimatedTotal] = useState(0);
  const [matchedItems, setMatchedItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const validItems = items.filter((it) => it.name.trim() !== '');

  const buildOrderText = () =>
    validItems
      .map((it) => {
        const q = parseInt(it.qty, 10) || 1;
        return `${it.name.trim()} x${q}`;
      })
      .join('\n');

  const handleItemChange = (index, field, value) => {
    setItems((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [field]: value } : row))
    );
  };

  const handleAddRow = () => {
    setItems((prev) => [...prev, { name: '', qty: '' }]);
  };

  const handleDoneWithItems = async () => {
    if (validItems.length === 0) {
      setError('Please add at least one item.');
      return;
    }
    setError(null);
    try {
      const text = buildOrderText();
      const data = await estimateOrder(text);
      setEstimatedTotal(data?.estimatedTotal || 0);
      setMatchedItems(data?.matched || []);
    } catch (err) {
      console.error('Estimate failed:', err);
    }
    setStep(2);
  };

  const handleDoneLocation = () => {
    if (!dropLocation) {
      setError('Please choose a drop location.');
      return;
    }
    setError(null);
    setStep(3);
  };

  const handleSubmit = async () => {
    const orderText = buildOrderText();
    if (!orderText) {
      setError('ORDER CANNOT BE EMPTY.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const customer_id = getCustomerIdFromToken();
      if (!customer_id) {
        setError('Please sign in to place an order.');
        setLoading(false);
        return;
      }

      const payload = {
        customer_id,
        pickup_location: store,
        delivery_hostel: dropLocation,
        delivery_room: roomNumber,
        special_instructions: orderText,
        total_price: estimatedTotal > 0 ? estimatedTotal : 100,
        // itemised receipt persisted in order_items
        items: matchedItems.map((m) => ({
          name: m.name,
          quantity: m.qty,
          unit_price: m.qty ? m.subtotal / m.qty : m.subtotal,
        })),
      };

      const response = await createOrder(payload);
      const createdId = response?.order?.order_id || response?.order_id;
      if (createdId) {
        storeOrderID(createdId);
      }
      navigate('/order/searching');
    } catch (err) {
      setError((err.message || 'SOMETHING WENT WRONG. TRY AGAIN.').toUpperCase());
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="figma-screen new-order-screen">
        <LoadingPixel />
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="figma-screen new-order-screen">
      {error && <div className="new-order__error">{error}</div>}

      {step === 1 && (
        <div className="new-order__step">
          <h1 className="figma-heading new-order__title">
            What are we ordering ?
          </h1>

          <div className="new-order__rows">
            {items.map((row, idx) => (
              <div key={idx} className="new-order__row">
                <input
                  type="text"
                  className="new-order__item-input"
                  placeholder="Item"
                  value={row.name}
                  onChange={(e) => handleItemChange(idx, 'name', e.target.value)}
                  aria-label={`Item ${idx + 1}`}
                />
                <input
                  type="number"
                  min="1"
                  className="new-order__qty-input"
                  placeholder="Qty"
                  value={row.qty}
                  onChange={(e) => handleItemChange(idx, 'qty', e.target.value)}
                  aria-label={`Quantity ${idx + 1}`}
                />
              </div>
            ))}
          </div>

          <button
            type="button"
            className="new-order__add-btn"
            onClick={handleAddRow}
            aria-label="Add another item"
          >
            <img src={iconPlus} alt="Add item" className="new-order__add-icon" />
          </button>

          <button
            type="button"
            className="figma-dark-btn new-order__primary-btn"
            onClick={handleDoneWithItems}
          >
            Done with items
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="new-order__step">
          <h1 className="figma-heading new-order__title">
            Where do we drop the order ?
          </h1>

          <div className="new-order__location-fields">
            <div className="new-order__select-wrap">
              <select
                className="new-order__select"
                value={dropLocation}
                onChange={(e) => setDropLocation(e.target.value)}
                aria-label="Choose location"
              >
                <option value="">Choose location</option>
                {CAMPUS_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
              <img
                src={dropdownTri}
                alt=""
                aria-hidden="true"
                className="new-order__select-tri"
              />
            </div>

            <input
              type="text"
              className="new-order__room-input"
              placeholder="Room num (opt)"
              value={roomNumber}
              onChange={(e) => setRoomNumber(e.target.value)}
              aria-label="Room number optional"
            />
          </div>

          <button
            type="button"
            className="figma-dark-btn new-order__done-btn"
            onClick={handleDoneLocation}
          >
            Done
          </button>

          <button
            type="button"
            className="figma-dark-btn new-order__secondary-btn"
            onClick={() => {
              setError(null);
              setStep(1);
            }}
          >
            Change items
          </button>
        </div>
      )}

      {step === 3 && (
        <div className="new-order__step new-order__step--summary">
          <h1 className="figma-heading new-order__title new-order__title--summary">
            Here is the summary of your order
          </h1>

          <div className="new-order__summary-card">
            <div className="new-order__summary-meta">
              <div className="new-order__summary-row">
                <span>From</span>
                <span>{store}</span>
              </div>
              <div className="new-order__summary-row">
                <span>To</span>
                <span>
                  {dropLocation}
                  {roomNumber ? ` (${roomNumber})` : ''}
                </span>
              </div>
            </div>

            <div className="new-order__summary-items">
              {validItems.map((it, idx) => (
                <div key={idx} className="new-order__summary-row">
                  <span>{it.name.trim()}</span>
                  <span>x{parseInt(it.qty, 10) || 1}</span>
                </div>
              ))}
            </div>

            <div className="new-order__summary-row new-order__summary-price">
              <span>Price</span>
              <span>{estimatedTotal > 0 ? `${estimatedTotal} RS` : 'TBD'}</span>
            </div>
          </div>

          <button
            type="button"
            className="figma-dark-btn new-order__summary-btn"
            onClick={handleSubmit}
          >
            Looks Good
          </button>

          <button
            type="button"
            className="figma-dark-btn new-order__summary-btn"
            onClick={() => {
              setError(null);
              setStep(1);
            }}
          >
            Modify Order
          </button>
        </div>
      )}

      <BottomNav />
    </div>
  );
}

export default NewOrderPage;
