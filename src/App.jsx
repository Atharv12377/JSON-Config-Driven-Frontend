import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Home } from './legacy/Home';
import { FlowPage } from './legacy/FlowPage';
import './styles/globals.css';

/**
 * App.jsx — Root of the application.
 *
 * Sets up client-side routing with two routes:
 *   /            → Home page (pick a flow)
 *   /flow/:flowId → FlowPage (runs the engine for the selected flow)
 *
 * The router uses BrowserRouter (HTML5 history API), which gives clean URLs.
 */
function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/flow/:flowId" element={<FlowPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
