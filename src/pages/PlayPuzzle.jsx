import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
    DndContext,
    closestCenter,
    DragOverlay,
    MouseSensor,
    TouchSensor,
    useSensor,
    useSensors
} from '@dnd-kit/core';
import {
    SortableContext,
    rectSortingStrategy,
    arrayMove
} from '@dnd-kit/sortable';
import { SortableTile } from '../components/SortableTile';
import { decodeGameData } from '../utils/puzzleUtils';
import { motion, AnimatePresence } from 'framer-motion';
import { RotateCw, Clock, CheckCircle2, Home, HelpCircle, Eye, EyeOff } from 'lucide-react';

const PlayPuzzle = () => {
    const [params] = useSearchParams();
    const navigate = useNavigate();

    // Game Data
    const [gameData, setGameData] = useState(null);
    const [items, setItems] = useState([]); // Array of tile objects { id, nativeIndex }
    const [lockedIndices, setLockedIndices] = useState([]); // Indices (0 to N-1) that are locked

    // Stats
    const [status, setStatus] = useState('loading'); // loading, playing, won
    const [timer, setTimer] = useState(0);
    const [moves, setMoves] = useState(0);
    const [showHint, setShowHint] = useState(false);

    // Dnd Sensors
    const sensors = useSensors(
        useSensor(MouseSensor, { activationConstraint: { distance: 10 } }),
        useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } })
    );

    // Initialize
    useEffect(() => {
        const rawData = params.get('d');
        if (!rawData) {
            alert("잘못된 게임 링크입니다.");
            navigate('/');
            return;
        }

        const decoded = decodeGameData(rawData);
        if (!decoded) {
            alert("데이터를 불러올 수 없습니다.");
            navigate('/');
            return;
        }

        setGameData(decoded);

        // Init Tiles
        const size = decoded.g; // grid size
        const total = size * size;

        // Create tiles
        const initialTiles = Array.from({ length: total }, (_, i) => ({
            id: `tile-${i}`,
            nativeIndex: i
        }));

        // Shuffle
        // Make sure it doesn't accidentally solve itself too much
        let shuffled = [...initialTiles];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }

        setItems(shuffled);
        setStatus('playing');
    }, [params, navigate]);

    // Timer
    useEffect(() => {
        if (status === 'playing') {
            const interval = setInterval(() => setTimer(t => t + 1), 1000);
            return () => clearInterval(interval);
        }
    }, [status]);

    // Check correctness and Lock
    useEffect(() => {
        if (status !== 'playing') return;

        const newLocked = [];
        let correctCount = 0;

        items.forEach((item, index) => {
            // Logic: A tile is defined as "Correct" if it is in the slot matching its nativeIndex.
            // E.g. Tile with nativeIndex 0 is at items[0].
            if (item.nativeIndex === index) {
                newLocked.push(index);
                correctCount++;
            }
        });

        setLockedIndices(newLocked);

        if (correctCount === items.length && items.length > 0) {
            setStatus('won');
        }
    }, [items, status]);

    // DND Handlers
    const handleDragEnd = (event) => {
        const { active, over } = event;

        if (active.id !== over.id) {
            const oldIndex = items.findIndex(item => item.id === active.id);
            const newIndex = items.findIndex(item => item.id === over.id);

            // Prevent moving locked tiles or swapping onto locked tiles
            // Actually SortableTile has `disabled` prop so DragStart won't trigger for locked items.
            // But we must also check if the TARGET is locked.
            if (lockedIndices.includes(oldIndex) || lockedIndices.includes(newIndex)) {
                return;
            }

            setItems((prev) => {
                // SWAP implementation
                const newArray = [...prev];
                // Standard dnd-kit arrayMove shifts items. We want SWAP.
                // [newArray[oldIndex], newArray[newIndex]] = [newArray[newIndex], newArray[oldIndex]];
                // BUT wait, arrayMove is standard for sortable lists.
                // If I use arrayMove, adjacent items shift.
                // Puzzle logic usually requires SWAP.
                // Let's use swap logic manually.

                const temp = newArray[oldIndex];
                newArray[oldIndex] = newArray[newIndex];
                newArray[newIndex] = temp;

                return newArray;
            });

            setMoves(m => m + 1);
        }
    };

    if (status === 'loading' || !gameData) {
        return <div className="min-h-screen bg-gray-900 flex items-center justify-center text-white">Loading...</div>;
    }

    // Calculate reveal
    // We want to map characters to Grid Slots (0 to Total-1).
    // messageChars[i] corresponds to Slot[i].
    // If Slot[i] is locked (has correct tile), reveal char.
    // If message length > total tiles, we distribute chunks.

    const gridSize = gameData.g;
    const totalTiles = gridSize * gridSize;
    const messageChunks = useMemo(() => {
        const msg = gameData.m;
        const itemsPerChunk = Math.ceil(msg.length / totalTiles);
        const chunks = [];
        for (let i = 0; i < totalTiles; i++) {
            // Distribute fairly
            // Actually simpler: spread characters across the grid.
            // char index j maps to slot floor(j / charsPerSlot) ? No.
            // Better: Split string into `totalTiles` parts.
            const start = Math.floor(i * msg.length / totalTiles);
            const end = Math.floor((i + 1) * msg.length / totalTiles);
            chunks.push(msg.substring(start, end));
        }
        return chunks;
    }, [gameData.m, totalTiles]);

    return (
        <div className="min-h-screen bg-gray-900 text-white p-4 flex flex-col items-center">
            {/* Header / Nav */}
            <div className="w-full max-w-lg flex justify-between items-center mb-6">
                <button onClick={() => navigate('/')} className="p-2 bg-white/10 rounded-full hover:bg-white/20">
                    <Home className="w-5 h-5" />
                </button>
                <div className="flex gap-4 text-sm font-mono bg-black/40 px-4 py-2 rounded-xl">
                    <div className="flex items-center gap-1 text-pink-400">
                        <Clock className="w-4 h-4" />
                        {Math.floor(timer / 60)}:{String(timer % 60).padStart(2, '0')}
                    </div>
                    <div className="flex items-center gap-1 text-violet-400">
                        <RotateCw className="w-4 h-4" />
                        {moves}
                    </div>
                </div>
                <button
                    onMouseDown={() => setShowHint(true)}
                    onMouseUp={() => setShowHint(false)}
                    onTouchStart={() => setShowHint(true)}
                    onTouchEnd={() => setShowHint(false)}
                    className="p-2 bg-white/10 rounded-full hover:bg-white/20 active:bg-pink-500"
                >
                    {showHint ? <Eye className="w-5 h-5 text-pink-300" /> : <EyeOff className="w-5 h-5" />}
                </button>
            </div>

            <div className="flex-1 flex flex-col items-center justify-center w-full max-w-md relative">
                {/* Progress Bar */}
                <div className="w-full h-1 bg-gray-800 rounded-full mb-4 overflow-hidden">
                    <motion.div
                        className="h-full bg-gradient-to-r from-pink-500 to-violet-500"
                        initial={{ width: 0 }}
                        animate={{ width: `${(lockedIndices.length / totalTiles) * 100}%` }}
                    />
                </div>

                {/* Puzzle Board */}
                <div
                    className="relative w-full aspect-square bg-black/50 rounded-2xl p-2 border border-white/10 shadow-2xl"
                >
                    <DndContext
                        sensors={sensors}
                        collisionDetection={closestCenter}
                        onDragEnd={handleDragEnd}
                    >
                        <SortableContext items={items} strategy={rectSortingStrategy}>
                            <div
                                className="grid w-full h-full gap-1"
                                style={{ gridTemplateColumns: `repeat(${gridSize}, 1fr)` }}
                            >
                                {items.map((item, index) => {
                                    const isLocked = lockedIndices.includes(index);
                                    return (
                                        <SortableTile
                                            key={item.id}
                                            id={item.id}
                                            index={index}
                                            image={gameData.i}
                                            gridSize={gridSize}
                                            correctId={item.nativeIndex}
                                            isLocked={isLocked}
                                        />
                                    );
                                })}
                            </div>
                        </SortableContext>
                    </DndContext>

                    {/* Hint Overlay */}
                    <AnimatePresence>
                        {showHint && (
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="absolute inset-0 z-50 pointer-events-none p-2 rounded-2xl overflow-hidden"
                            >
                                <img src={gameData.i} className="w-full h-full object-cover rounded-lg opacity-50" />
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>

            {/* Message Area */}
            <div className="w-full max-w-md mt-8 min-h-[100px] bg-white/5 backdrop-blur-md rounded-2xl p-6 text-center border border-white/10 relative overflow-hidden">
                {/* Status Text when won */}
                {status === 'won' && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center z-20"
                    >
                        <div className="text-4xl mb-2">🎉</div>
                        <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-pink-500 to-violet-500 mb-2">
                            해독 완료!
                        </h2>
                        <p className="text-white text-lg font-medium p-4">{gameData.m}</p>
                        <button onClick={() => navigate('/')} className="mt-4 px-6 py-2 bg-white text-black rounded-full text-sm font-bold">
                            나도 비밀편지 쓰기
                        </button>
                    </motion.div>
                )}

                <p className="text-sm text-gray-400 mb-2 uppercase tracking-widest">Decoded Message</p>
                <div className="flex flex-wrap justify-center gap-0.5 text-lg font-bold leading-relaxed text-pink-200">
                    {/* 
               We render the message exactly as it corresponds to the grid slots.
               If slot i is locked, chunk i is visible.
               Else chunk i is blurred/hidden.
            */}
                    {/* Actually, mapping grid slots physically to text flow is confusing if grid is 2D and text is 1D.
                But we agreed: "Tile 0 (top left)" reveals "Start of message".
                So we iterate through the SLOTS (0 to total-1).
            */}
                    {Array.from({ length: totalTiles }).map((_, i) => {
                        const isRevealed = lockedIndices.includes(i);
                        const chunk = messageChunks[i];
                        if (!chunk) return null;

                        return (
                            <span key={i} className="relative transition-all duration-500">
                                <span className={isRevealed ? "text-pink-300 drop-shadow-sm" : "text-transparent bg-clip-text bg-white blur-md select-none opacity-30"}>
                                    {chunk}
                                </span>
                            </span>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

export default PlayPuzzle;
