export function Preloader({ percent, opacity, done }) {
  return (
    <div
      id="loader"
      className={done ? 'done' : undefined}
      role="progressbar"
      aria-label="Loading the pond"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
    >
      <div className="inner">
        <div
          id="percentage"
          aria-hidden="true"
          style={opacity < 1 ? { opacity } : undefined}
        >
          {percent}
        </div>
      </div>
    </div>
  );
}
