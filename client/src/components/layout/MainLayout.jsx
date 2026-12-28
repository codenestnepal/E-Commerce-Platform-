import { Outlet } from "react-router-dom";

export const MainLayout = ({ children }) => {
  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">NILE<span>.</span>STORE</div>
        <nav>
          <ul>
            <li><a href="/">Home</a></li>
            <li><a href="shop">Shop</a></li>
            <li><a href="categories">Categories</a></li>
            <li><a href="about">About</a></li>
            <li><a href="contact">Contact</a></li>
          </ul>
        </nav>
      </aside>

      <main className="main">
        {children}
      </main>
    </div>
  );
};

export const AuthLayout = ({ children }) => {
  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">NILE<span>.</span>STORE</div>
        <nav>
          <ul>
            <li><a href="/">Home</a></li>
            <li><a href="shop">Shop</a></li>
          </ul>
        </nav>
      </aside>

      <main className="main">
        {children}
      </main>
    </div>
  );
};