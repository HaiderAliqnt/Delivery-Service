import React, { useState, useEffect } from "react";
import BottomNav from "../../components/BottomNav/BottomNav";
import { getAvailableDeliverers } from "../../api/deliverer.js";
import avatarImg from "../../assets/figma/avatar.png";
import "./NPCListPage.css";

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
            setNpcs(Array.isArray(data) ? data : []);
            setError(null);
            setLoading(false);
          }
        })
        .catch(() => {
          if (mounted) {
            setError("Something went wrong. Please try again.");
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
    <div className="figma-screen npc-screen">
      <div className="npc-header">
        <h1 className="figma-heading">Online Deliverers</h1>
        <p className="npc-subtitle">
          {loading
            ? "Checking who is active on campus..."
            : `${npcs.length} deliverer${npcs.length === 1 ? "" : "s"} currently online`}
        </p>
      </div>

      <div className="npc-content">
        {loading && (
          <div className="figma-panel npc-empty-card">
            <p className="npc-empty-text">Loading online deliverers...</p>
          </div>
        )}

        {!loading && error && (
          <div className="figma-panel npc-empty-card">
            <p className="npc-error-text">{error}</p>
          </div>
        )}

        {!loading && !error && npcs.length === 0 && (
          <div className="figma-panel npc-empty-card">
            <p className="npc-empty-text">No deliverers online right now.</p>
            <p className="npc-empty-sub">This list refreshes automatically every 10 seconds.</p>
          </div>
        )}

        {!loading && !error && npcs.length > 0 && (
          <div className="figma-card-grid npc-grid">
            {npcs.map((npc, index) => (
              <div
                key={npc.user_id ?? index}
                className="figma-panel npc-card"
                style={{ animationDelay: `${Math.min(index * 60, 300)}ms` }}
              >
                <div className="npc-card__top">
                  <div className="npc-avatar-wrap">
                    <img src={avatarImg} alt={npc.name || "Deliverer"} className="npc-avatar" />
                    <span className="npc-online-dot" aria-label="Online" />
                  </div>
                  <div className="npc-info">
                    <h2 className="npc-name">{npc.name || "Deliverer"}</h2>
                    <p className="npc-location">
                      {npc.current_hostel ? `@ ${npc.current_hostel}` : "On Campus"}
                    </p>
                  </div>
                </div>

                <div className="npc-card__footer">
                  <span className="npc-status-pill">AVAILABLE</span>
                  <span className="npc-rating-pill">
                    ★ {npc.rating ?? "New"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
}

export default NPCListPage;
