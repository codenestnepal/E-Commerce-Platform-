import { Link } from "react-router-dom";

export const Footer = () => {
  return (
    <footer className="footer">
      <div className="footer-content">
        <a href="/" className="footer-logo">NILE<span>.</span>STORE</a>
        <p>Everything You Need, Delivered.</p>
        <div className="footer-links">
          <a href="#">Track Order</a>
          <a href="#">Customer Service</a>
          <a href="#">Privacy Policy</a>
          <a href="#">Terms of Use</a>
        </div>
      </div>
      <div className="footer-bottom">
        <p>2024 Nile E-Commerce Platform. All rights reserved.</p>
      </div>
    </footer>
  );
};