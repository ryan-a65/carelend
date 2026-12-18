function LoadingSpinner({ text = "Loading..." }) {
  return (
    <div className="d-flex flex-column align-items-center justify-content-center py-5 my-4">
      <div className="luxury-spinner mb-3" role="status" aria-label={text}>
        <div className="luxury-spinner-inner" />
      </div>
      <span className="small text-warning fw-semibold text-uppercase" style={{ letterSpacing: "0.12em" }}>
        {text}
      </span>
    </div>
  );
}

export default LoadingSpinner;
