import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import CrmWorkspace from './CrmWorkspace';

// The legacy nightly-agent UI remains in source but is not exposed by default.
// Customer data is served only after the server has authenticated the session.
export default function App() {
  return <BrowserRouter>
    <Routes>
      <Route path="/*" element={<CrmWorkspace/>}/>
    </Routes>
  </BrowserRouter>;
}
