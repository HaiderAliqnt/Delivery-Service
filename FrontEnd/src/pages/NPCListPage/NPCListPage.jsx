import React, { useState, useEffect } from 'react';
import NavBar from '../../components/NavBar/NavBar';
import DelivererCard from '../../components/DelivererCard/DelivererCard';
import LoadingPixel from '../../components/LoadingPixel/LoadingPixel';
import { getAvailableDeliverers } from '../../api/deliverer.js';
import '../ErrorPanel/ErrorPanel.css';
import './NPCListPage.css';

// Lists deliverers who are currently online (GET /deliverer/available).
function NPCListPage() {
  const [npcs, setNpcs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    const load = () =>
      getAvailableDeliverers()
        .then((data) => {
          if (mounted) {
            setNpcs(data);
            setError(null);
            setLoading(false);
          }
        })
        .catch(() => {
          if (mounted) {
            setError('SOMETHING WENT WRONG. TRY AGAIN.');
            setLoading(false);
          }
        });
    load();
    const interval = setInterval(load, 10000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  return (
    <div className="page-container">
      <NavBar title="ONLINE DELIVERERS" />

      <div className="page-content">
        <p className="section-label">AVAILABLE NPCS</p>

        {loading && <LoadingPixel />}
        {error && <div className="error-panel">{error}</div>}

        {!loading && !error && npcs.length === 0 && <p className="muted-text">NO NPCS ONLINE</p>}

        {!loading && !error && npcs.length > 0 && (
          <div className="npc-list">
            {npcs.map((npc) => (
              <DelivererCard
                key={npc.user_id}
                deliverer={{
                  name: `${npc.name}${npc.current_hostel ? ` @ ${npc.current_hostel}` : ''}`,
                  rating: npc.rating ?? 'new',
                }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default NPCListPage;
