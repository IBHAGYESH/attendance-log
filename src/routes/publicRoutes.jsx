import React from "react";

import LazyLoadComponent from "../components/LazyLoadComponent";
import { Navigate } from "react-router-dom";

const PublicLayout = React.lazy(() => import("../layouts/PublicLayout"));
const AuthenticatedLayout = React.lazy(() =>
  import("../layouts/AuthenticatedLayout")
);

const Home = React.lazy(() => import("../pages/Home"));
const LogHistory = React.lazy(() => import("../pages/LogHistory"));
const Projects = React.lazy(() => import("../pages/Projects"));
const NotFound = React.lazy(() => import("../pages/NotFound"));

const publicRoutes = [
  {
    path: "/",
    element: LazyLoadComponent(<AuthenticatedLayout />),
    children: [
      {
        index: true,
        element: LazyLoadComponent(<Home />),
      },
      {
        path: "home",
        element: LazyLoadComponent(<Home />),
      },
      {
        path: "log-history",
        element: LazyLoadComponent(<LogHistory />),
      },
      {
        path: "projects",
        element: LazyLoadComponent(<Projects />),
      },
      {
        path: "*",
        skipLazyLoad: true,
        element: <Navigate to="/" />,
      },
    ],
  },
  {
    path: "*",
    element: LazyLoadComponent(<NotFound />),
  },
];

export default publicRoutes;
