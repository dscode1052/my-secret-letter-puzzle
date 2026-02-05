import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

export const SortableTile = ({ id, image, gridSize, isLocked, correctId }) => {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging
    } = useSortable({ id: id, disabled: isLocked });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 50 : (isLocked ? 0 : 10),
        opacity: isDragging ? 0.8 : 1,
        touchAction: 'none' // Important for mobile drag
    };

    const row = Math.floor(correctId / gridSize);
    const col = correctId % gridSize;

    // Background positioning
    // For 3x3: 
    // col 0 -> 0%
    // col 1 -> 50%
    // col 2 -> 100%
    const bgX = gridSize === 1 ? 0 : (col / (gridSize - 1)) * 100;
    const bgY = gridSize === 1 ? 0 : (row / (gridSize - 1)) * 100;

    return (
        <div
            ref={setNodeRef}
            style={style}
            {...attributes}
            {...listeners}
            className={`relative w-full aspect-square rounded-lg overflow-hidden shadow-md border border-white/10 ${isLocked ? 'cursor-default grayscale-0 brightness-110 z-0' : 'cursor-grab hover:scale-[1.02] active:cursor-grabbing hover:shadow-lg hover:border-white/30 brightness-90'} transition-all duration-200`}
        >
            <div
                className="absolute inset-0 w-full h-full bg-no-repeat"
                style={{
                    backgroundImage: `url(${image})`,
                    backgroundPosition: `${bgX}% ${bgY}%`,
                    backgroundSize: `${gridSize * 100}%`,
                }}
            />

            {/* Highlighting locked tiles */}
            {isLocked && (
                <div className="absolute inset-0 ring-2 ring-emerald-400/50 pointer-events-none" />
            )}
        </div>
    );
};
