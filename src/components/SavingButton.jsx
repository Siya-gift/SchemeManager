import React from "react";

function SavingButton({
  loading = false,
  disabled = false,
  className = "",
  children,
  type = "button",
  ...buttonProps
}) {
  return (
    <button
      {...buttonProps}
      type={type}
      disabled={loading || disabled}
      aria-busy={loading}
      className={`${className} disabled:cursor-not-allowed disabled:opacity-60 relative h-12 min-w-25`}
    >
      <span className="absolute inset-0 z-10 no-word-break flex items-center justify-center w-full h-full min-w-15">
        {loading ? (
          <div className="dot-loader" role="status" aria-label="Saving">
            <span className="dot"></span>
            <span className="dot"></span>
            <span className="dot"></span>
            <span className="dot"></span>
          </div>
        ) : (
          children
        )}
      </span>
    </button>
  );
}

export default SavingButton;
