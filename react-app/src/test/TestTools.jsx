import { useLocation, useNavigate } from "react-router";

function TestTools() {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <div>
      <output data-testid="location">{location.pathname}</output>
      <button data-testid="history-back" onClick={() => navigate(-1)}>
        history back
      </button>
      <button data-testid="history-forward" onClick={() => navigate(1)}>
        history forward
      </button>
    </div>
  );
}

export default TestTools;