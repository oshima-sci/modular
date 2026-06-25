import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useParams,
} from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import LibraryList from "./components/LibraryList";
import Library from "./components/Library";
import "./App.css";

const queryClient = new QueryClient();

// Old shared links used /public-library/:id (the previous oshima/app route).
// The current app serves libraries at /library/:id, so redirect the old path.
function PublicLibraryRedirect() {
  const { libraryId } = useParams();
  return <Navigate to={`/library/${libraryId}`} replace />;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <div className="w-screen h-screen">
          <Routes>
            <Route path="/" element={<LibraryList />} />
            <Route path="/library/:libraryId" element={<Library />} />
            <Route
              path="/public-library/:libraryId"
              element={<PublicLibraryRedirect />}
            />
          </Routes>
        </div>
      </BrowserRouter>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}

export default App;
