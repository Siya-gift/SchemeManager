import { useNavigate } from "react-router-dom";

function BackButton({ children, className = "" }) {
  const navigate = useNavigate();

  return (
    <button
      type="button"
      className={className}
      onClick={() => navigate(-1)}
    >
      {children}
    </button>
  );
}

export default BackButton;
