import { StrictMode, Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, Navigate, RouterProvider } from "react-router-dom";

//External Libs
//Fontawesome
import "../node_modules/@fortawesome/fontawesome-free/css/all.min.css";
//Bootstrap
import "../node_modules/bootstrap/dist/css/bootstrap.min.css";
import "../node_modules/bootstrap/dist/js/bootstrap.js";

//App outlet
import App from "./App";
import "./assets/fonts/uU9NCBsR6Z2vfE9aq3bh0NSDqFeedTMXxPQ.woff2";
import "./assets/fonts/uU9NCBsR6Z2vfE9aq3bh2dSDqFeedTMXxPQ.woff2";
import "./assets/fonts/uU9NCBsR6Z2vfE9aq3bh0dSDqFeedTMXxPQ.woff2";
import "./assets/fonts/uU9NCBsR6Z2vfE9aq3bh3tSDqFeedTMXxPQ.woff2";
import "./assets/fonts/uU9NCBsR6Z2vfE9aq3bh09SDqFeedTMXxPQ.woff2";
import "./assets/fonts/uU9NCBsR6Z2vfE9aq3bh3dSDqFeedTMX.woff2";
import "./main.css";

// Route-level lazy imports to keep initial bundle small
const Home = lazy(() => import("./pages/Home/Home"));
const Dashboard = lazy(() => import("./pages/Dashboard/Dashboard"));
const Login = lazy(() => import("./pages/Login/Login.jsx"));
const Signup = lazy(() => import("./pages/Signup/Signup.jsx"));
const Landing = lazy(() => import("./pages/Landing/Landing.jsx"));

const routeFallback = (
  <div className="d-flex justify-content-center align-items-center vh-100 text-secondary">
    Loading...
  </div>
);

function withSuspense(element) {
  return <Suspense fallback={routeFallback}>{element}</Suspense>;
}

const router = createBrowserRouter([
  {
    path: "/",
    errorElement: <Navigate to="/" replace />,
    children: [
      {
        path: "/",
        index: true,
        element: withSuspense(<Landing />),
      },
      {
        element: <App />,
        children: [
          {
            path: "/dashboard",
            element: withSuspense(<Home />),
          },
          {
            path: "/w/:viewID",
            element: withSuspense(<Dashboard />),
          },
        ],
      },
      {
        path: "/login",
        element: withSuspense(<Login />),
      },
      {
        path: "/signup",
        element: withSuspense(<Signup />),
      },
    ],
  },
]);

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <RouterProvider router={router}></RouterProvider>
  </StrictMode>
);
