import "./index.css";
import "./i18n/config";
import "@fontsource/cherry-swash/400.css";
import "@fontsource/cherry-swash/700.css";
import { createRoot } from "react-dom/client";
import {
  createHashRouter,
  RouterProvider,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { Home } from "./pages/Home";
import { Pairing } from "./pages/Pairing";
import { GiftSuggestions } from "./pages/GiftSuggestions";
import { useEffect } from "react";

function Redirect({ to }: { to: string }) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    navigate(`${to}?${searchParams.toString()}`);
  }, []);

  return null;
}

const router = createHashRouter([
  {
    path: "/",
    element: <Home />,
  },
  {
    path: "/pairing",
    element: <Pairing />,
  },
  {
    path: "/p/:token",
    element: <Pairing />,
  },
  {
    path: "/gift-suggestions",
    element: <GiftSuggestions />,
  },
  {
    path: "/pairing.html",
    element: <Redirect to="/pairing" />,
  },
]);

const root = createRoot(document.getElementById("root")!);
root.render(<RouterProvider router={router} />);
