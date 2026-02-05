import React from 'react';
import { Routes, Route } from 'react-router-dom';
import CreatePuzzle from './pages/CreatePuzzle';
import PlayPuzzle from './pages/PlayPuzzle';

function App() {
  return (
    <Routes>
      <Route path="/" element={<CreatePuzzle />} />
      <Route path="/play" element={<PlayPuzzle />} />
    </Routes>
  );
}

export default App;
