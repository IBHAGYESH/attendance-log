import { useRoutes } from "react-router-dom";
import publicRoutes from "./routes/publicRoutes";

function App() {
  const routesData = useRoutes(publicRoutes);

  return <>{routesData}</>;
}

export default App;
