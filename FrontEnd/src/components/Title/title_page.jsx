import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './title_page.css';
import mascot from '../../assets/figma/mascot.png';

function Title_page() {
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => {
      navigate('/login');
    }, 3000);
    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <div
      id="title-page-container"
      className="figma-screen figma-screen--auth title-screen"
      onClick={() => navigate('/login')}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') navigate('/login');
      }}
    >
      <div className="title-screen__header">
        <h1 className="title-screen__logo">GIK GO!</h1>
      </div>

      <div className="title-screen__sheet">
        <img src={mascot} alt="GIK GO delivery mascot" className="title-screen__mascot" />
      </div>
    </div>
  );
}

export default Title_page;
