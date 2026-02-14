import React from 'react';

const ScoreBoard = ({ gameData, activePlayerIndex, onFrameClick }) => {
    const players = gameData?.players || [];

    const getSymbol = (roll, roll2) => {
        if (roll === 10) return 'X';
        if (roll2 !== null && (roll + (roll2 || 0) === 10)) return '/';
        return roll ?? '';
    };

    return (
        <div className="mt-8 overflow-x-auto">
            <table className="min-w-full border-collapse border border-gray-300 shadow-sm">
                <thead className="bg-gray-800 text-white">
                    <tr>
                        <th className="p-3 text-left w-48">Player</th>
                        {Array.from({ length: 10 }).map((_, i) => (
                            <th key={i} className="p-3 border-l border-gray-600 w-16 text-center">{i + 1}</th>
                        ))}
                        <th className="p-3 border-l border-gray-600 w-20 text-center">Total</th>
                    </tr>
                </thead>
                <tbody className="bg-white">
                    {players.map((player, idx) => {
                        const isActive = idx === activePlayerIndex;
                        return (
                            <tr key={player.id} className={`${isActive ? 'bg-blue-50 ring-2 ring-blue-500 ring-inset' : ''}`}>
                                <td className="p-3 font-semibold text-gray-800 border-r border-gray-200 flex items-center gap-2">
                                    {player.name}
                                    {isActive && <span className="text-blue-600 animate-pulse text-xs">● Active</span>}
                                </td>
                                {player.frames.map((f) => (
                                    <td
                                        key={f.frameNumber}
                                        className="p-0 border-r border-gray-200 align-top cursor-pointer hover:bg-blue-100"
                                        onClick={() => isActive && onFrameClick && onFrameClick(idx, f.frameNumber)}
                                    >
                                        <div className="flex flex-col h-full">
                                            <div className="flex h-8 border-b border-gray-100">
                                                <span className="w-1/2 flex items-center justify-center border-r border-gray-100 text-sm h-full">
                                                    {getSymbol(f.roll1, f.roll2)}
                                                </span>
                                                <span className="w-1/2 flex items-center justify-center text-sm bg-gray-50 h-full">
                                                    {f.roll2 ?? ''}
                                                </span>
                                            </div>
                                            <div className="h-8 flex items-center justify-center font-bold text-gray-900">
                                                {f.score}
                                            </div>
                                        </div>
                                    </td>
                                ))}
                                <td className="p-3 text-center font-bold text-xl text-blue-600">
                                    {player.frames[player.frames.length - 1]?.score ?? 0}
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
};

export default ScoreBoard;
